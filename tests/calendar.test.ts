// The in-game calendar (src/world/Calendar.ts): creating an event with invites as RaidLedger does,
// the throttles and refusals in the client's words, the server's event list and the day lists.
import assert from "node:assert/strict";
import test from "node:test";
import { OPCODES } from "../src/generated/protocol.ts";
import { PacketReader } from "../src/net/PacketReader.ts";
import { PacketWriter } from "../src/net/PacketWriter.ts";
import type { WorldPacket } from "../src/net/WorldConnection.ts";
import { createInterface } from "../src/ui/Interface.ts";
import { Calendar, decodeTime, encodeTime, type WowTime } from "../src/world/Calendar.ts";
import { unpackTime } from "../src/world/WorldClient.ts";

const PLAYER = 2n, MEMBER = 5n, OTHER = 9n;
const TEXTS: Record<string, string> = {
  CALENDAR_ERROR_INVITE_THROTTLED: "Ihr ladet zu schnell ein.",
  PLAYER_NOT_FOUND: "Spieler nicht gefunden.",
  CALENDAR_ERROR_EVENT_TIME_PASSED: "Ihr könnt keinen Termin in der Vergangenheit anlegen.",
  CALENDAR_ERROR_NEEDS_TITLE: "Der Termin braucht einen Titel.",
  CALENDAR_ERROR_ALREADY_INVITED_TO_EVENT_S: "%s ist bereits eingeladen.",
  CALENDAR_ERROR_EVENTS_EXCEEDED: "Ihr habt bereits %d Termine.",
  RAID_DIFFICULTY_10PLAYER: "10 Spieler",
  RAID_DIFFICULTY_25PLAYER: "25 Spieler",
};
const MAPS: Record<number, string> = { 603: "Ulduar", 631: "Eiskronenzitadelle" };
const DIFFICULTY_KEYS = ["RAID_DIFFICULTY_10PLAYER", "RAID_DIFFICULTY_25PLAYER"];

function setup(now: WowTime = { year: 26, month: 11, day: 0, hour: 18, minute: 0 }) {
  const handlers = new Map<number, (packet: WorldPacket) => void>();
  const sent: { opcode: number; payload: Uint8Array }[] = [];
  const events: unknown[][] = [];
  const unmodelled: string[] = [];
  const names = new Map<bigint, string>([[PLAYER, "Test"], [MEMBER, "Raidmember"]]);
  const waiting = new Map<bigint, ((name: string) => void)[]>();
  let clock = 10_000;
  const calendar = new Calendar({
    session: { on: (opcode, handler) => { handlers.set(opcode, handler); }, send: (opcode, payload) => { sent.push({ opcode, payload }); } },
    emit: (...args) => events.push(args),
    text: (name) => TEXTS[name],
    player: () => PLAYER,
    level: () => 80,
    now: () => now,
    clock: () => clock,
    nameOf: (guid) => names.get(guid),
    whenNamed: (guid, then) => { const known = names.get(guid); if (known) then(known); else waiting.set(guid, [...(waiting.get(guid) ?? []), then]); },
    unmodelled: (what) => unmodelled.push(what),
    mapName: (map) => MAPS[map],
    difficultyKey: (map, difficulty) => (MAPS[map] ? DIFFICULTY_KEYS[difficulty] : undefined),
  });
  const ui = createInterface();
  calendar.install(ui.runtime);
  const lua = (source: string): string => {
    ui.runtime.lua.run(`RESULT = (function() local t = { ${source} } local out = {} for i = 1, table.maxn(t) do out[i] = tostring(t[i]) end return table.concat(out, ",") end)()`, "=test");
    ui.runtime.lua.getGlobal("RESULT");
    const value = ui.runtime.lua.toString(-1) ?? "";
    ui.runtime.lua.pop(1);
    return value;
  };
  const receive = (opcode: number, payload: PacketWriter) => handlers.get(opcode)!({ opcode, payload: payload.toUint8Array() });
  const name = (guid: bigint, value: string) => { names.set(guid, value); for (const then of waiting.get(guid) ?? []) then(value); waiting.delete(guid); };
  return { calendar, ui, sent, events, unmodelled, lua, receive, name, advance: (ms: number) => { clock += ms; } };
}

const named = (events: unknown[][], event: string) => events.filter((each) => each[0] === event);

test("RaidLedger's flow: a new raid event, invites one at a time, the add, and the event in the server's list", () => {
  const { sent, events, lua, receive, advance } = setup();
  lua("OpenCalendar(), OpenCalendar()");
  assert.deepEqual(sent.map((each) => each.opcode), [OPCODES.CMSG_CALENDAR_GET_CALENDAR], "OpenCalendar asks once per world entry");

  lua(`CalendarCloseEvent(), CalendarNewEvent(), CalendarEventSetType(1), CalendarEventSetTitle("Live Kalender"),
    CalendarEventSetDescription("Raid #43 - invites from RaidLedger"), CalendarEventSetDate(12, 25, 2026), CalendarEventSetTime(20, 0)`);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_INVITE_LIST"), [["CALENDAR_UPDATE_INVITE_LIST", true]]);
  assert.equal(lua("CalendarEventGetNumInvites()"), "1", "the creator is the first invite");
  assert.equal(lua("CalendarEventGetInvite(1)"), "Test,80,,,4,CREATOR,true,1,");

  lua(`CalendarEventInvite("raidmember")`);
  const invite = new PacketReader(sent.at(-1)!.payload);
  assert.equal(sent.at(-1)!.opcode, OPCODES.CMSG_CALENDAR_EVENT_INVITE);
  assert.deepEqual([invite.u64(), invite.u64(), invite.cString(), invite.u8(), invite.u8()], [0n, 1n, "Raidmember", 1, 0]);
  assert.equal(lua("CalendarIsActionPending()"), "true");
  lua(`CalendarEventInvite("Nobodyhere")`);
  assert.equal(sent.length, 2, "nothing goes out while an action is pending");

  // The server's pre-invite answer: the invitee joins the new event's list.
  receive(OPCODES.SMSG_CALENDAR_EVENT_INVITE, new PacketWriter().packedGuid(MEMBER).u64(0n).u64(0n).u8(80).u8(0).u8(0).u8(1));
  assert.equal(lua("CalendarIsActionPending()"), "false");
  assert.equal(lua("CalendarEventGetNumInvites()"), "2");
  assert.equal(named(events, "CALENDAR_UPDATE_INVITE_LIST").length, 2);

  advance(250);
  lua(`CalendarEventInvite("Nobodyhere")`);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Ihr ladet zu schnell ein."]);
  assert.equal(sent.length, 2, "a second invite within 2 s is refused, not sent");
  advance(2000);
  lua(`CalendarEventInvite("Nobodyhere")`);
  assert.equal(sent.length, 3);
  receive(OPCODES.SMSG_CALENDAR_COMMAND_RESULT, new PacketWriter().u32(0).u8(0).u8(0).u32(11));
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Spieler nicht gefunden."]);
  assert.equal(lua("CalendarIsActionPending()"), "false");
  lua(`CalendarEventInvite("raidmember")`);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Ihr ladet zu schnell ein."]);
  advance(2000);
  lua(`CalendarEventInvite("raidmember")`);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Raidmember ist bereits eingeladen."]);

  lua("CalendarAddEvent()");
  const add = sent.at(-1)!;
  assert.equal(add.opcode, OPCODES.CMSG_CALENDAR_ADD_EVENT);
  const body = new PacketReader(add.payload);
  const date = { year: 26, month: 11, day: 24, hour: 20, minute: 0 };
  assert.deepEqual(
    [body.cString(), body.cString(), body.u8(), body.u8(), body.u32(), body.u32(), body.u32(), body.u32(), body.u32(), body.u32()],
    ["Live Kalender", "Raid #43 - invites from RaidLedger", 0, 0, 100, 0xffffffff, encodeTime(date, -1), 0, 0x1, 2],
  );
  assert.deepEqual([body.packedGuid(), body.u8(), body.u8(), body.packedGuid(), body.u8(), body.u8()], [PLAYER, 3, 2, MEMBER, 0, 0]);
  body.assertFinished();
  assert.equal(unpackTime(encodeTime(date, -1)).day, 25, "the server reads the day as the client wrote it");
  lua("CalendarAddEvent()");
  assert.equal(sent.at(-1), add, "a second add while the first is pending sends nothing");

  // The server: the creator's own invite alert lists the event; then the event itself.
  const start = encodeTime(date);
  receive(OPCODES.SMSG_CALENDAR_EVENT_INVITE_ALERT, new PacketWriter().u64(77n).cString("Live Kalender").u32(start).u32(0x1).u32(0).i32(-1)
    .u64(501n).u8(3).u8(2).packedGuid(PLAYER).packedGuid(PLAYER));
  assert.equal(lua("CalendarIsActionPending()"), "true", "an invite alert leaves the action pending");
  const before = named(events, "CALENDAR_UPDATE_EVENT_LIST").length;
  lua("CalendarSetAbsMonth(12, 2026)");
  assert.equal(named(events, "CALENDAR_UPDATE_EVENT_LIST").length, before + 1, "CalendarSetAbsMonth fires the event list update at once");
  assert.equal(lua("CalendarGetNumDayEvents(0, 25)"), "1");
  assert.equal(lua("CalendarGetNumDayEvents(0, 24)"), "0");
  assert.equal(lua("CalendarGetDayEvent(0, 25, 1)"), "Live Kalender,20,0,PLAYER,,1,,CREATOR,4,Test,0,1,1,1,");
  receive(OPCODES.SMSG_CALENDAR_SEND_EVENT, new PacketWriter().u8(1).packedGuid(PLAYER).u64(77n).cString("Live Kalender").cString("Raid #43 - invites from RaidLedger")
    .u8(0).u8(0).u32(100).i32(-1).u32(0x1).u32(start).u32(0).u32(0).u32(2)
    .packedGuid(PLAYER).u8(80).u8(3).u8(2).u8(0).u64(501n).u32(0).cString("")
    .packedGuid(MEMBER).u8(80).u8(0).u8(0).u8(0).u64(502n).u32(0).cString(""));
  assert.equal(lua("CalendarIsActionPending()"), "false");
  assert.deepEqual(named(events, "CALENDAR_NEW_EVENT"), [["CALENDAR_NEW_EVENT", false]]);
  assert.equal(lua("CalendarEventGetNumInvites()"), "2");
  assert.equal(lua("CalendarEventGetInvite(2)"), "Raidmember,80,,,1,,false,1,", "invited (status 0) sorts after confirmed (3)");
});

test("refusals: no title, a time already passed, a day already gone; the add is throttled for 5 s", () => {
  const { sent, events, lua, advance } = setup();
  lua(`CalendarNewEvent(), CalendarEventSetDate(12, 1, 2026), CalendarEventSetTime(10, 0)`);
  lua("CalendarAddEvent()");
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Der Termin braucht einen Titel."]);
  lua(`CalendarEventSetTitle("Heute")`);
  lua("CalendarAddEvent()");
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Ihr könnt keinen Termin in der Vergangenheit anlegen."]);
  const errors = named(events, "CALENDAR_UPDATE_ERROR").length;
  lua(`CalendarEventSetDate(11, 30, 2026), CalendarEventSetTime(20, 0), CalendarAddEvent()`);
  assert.equal(named(events, "CALENDAR_UPDATE_ERROR").length, errors, "a day before today is dropped without a word (ValidateCreateDate)");
  assert.equal(sent.length, 0);
  lua(`CalendarEventSetDate(12, 2, 2026), CalendarAddEvent()`);
  assert.equal(sent.at(-1)!.opcode, OPCODES.CMSG_CALENDAR_ADD_EVENT);
  assert.equal(lua("CalendarCanAddEvent()"), "false");
  advance(5000);
  assert.equal(lua("CalendarCanAddEvent()"), "false", "still pending until the server answers");
  lua(`CalendarEventSetDate(13, 1, 2026)`);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "CALENDAR_ERROR_INVALID_DATE"], "a string the client lacks shows as its name");
  assert.equal(lua("CalendarIsActionPending()"), "false", "an error ends the pending action");
});

test("a refusal from the server names its argument; unknown names wait for the name query", () => {
  const { events, lua, receive, name } = setup();
  receive(OPCODES.SMSG_CALENDAR_COMMAND_RESULT, new PacketWriter().u32(0).u8(0).u8(0).u32(2));
  assert.deepEqual(named(events, "CALENDAR_UPDATE_ERROR").at(-1), ["CALENDAR_UPDATE_ERROR", "Ihr habt bereits 30 Termine."]);
  lua("CalendarNewEvent()");
  receive(OPCODES.SMSG_CALENDAR_EVENT_INVITE, new PacketWriter().packedGuid(OTHER).u64(0n).u64(0n).u8(70).u8(0).u8(0).u8(1));
  assert.equal(named(events, "CALENDAR_UPDATE_INVITE_LIST").length, 1, "no update until the invitee's name is known");
  name(OTHER, "Fremder");
  assert.equal(named(events, "CALENDAR_UPDATE_INVITE_LIST").length, 2);
  assert.equal(lua("CalendarEventGetInvite(2)"), "Fremder,70,,,1,,false,1,");
});

test("the server's calendar: the player's events by their invites, pending invites first, guild events without one", () => {
  const { events, lua, receive } = setup();
  const at = (day: number, hour: number) => encodeTime({ year: 26, month: 11, day, hour, minute: 30 });
  const writer = new PacketWriter().u32(2)
    .u64(1n).u64(11n).u8(3).u8(2).u8(0).packedGuid(PLAYER)     // own event, confirmed creator
    .u64(2n).u64(12n).u8(0).u8(0).u8(0).packedGuid(OTHER)      // invited by another, not answered
    .u32(4)
    .u64(1n).cString("Zul'Aman").u32(1).u32(at(9, 20)).u32(0x1).i32(-1).packedGuid(PLAYER)
    .u64(2n).cString("Archavon").u32(1).u32(at(9, 21)).u32(0x1).i32(-1).packedGuid(OTHER)
    .u64(3n).cString("Fremd").u32(1).u32(at(9, 19)).u32(0x1).i32(-1).packedGuid(OTHER)   // no invite: not listed
    .u64(4n).cString("Gildentreffen").u32(4).u32(at(10, 19)).u32(0x400).i32(-1).packedGuid(OTHER) // guild event: listed
    .u32(0).u32(0).u32(0).u32(0).u32(0).u32(0);
  receive(OPCODES.SMSG_CALENDAR_SEND_CALENDAR, writer);
  assert.deepEqual(named(events, "CALENDAR_UPDATE_PENDING_INVITES"), [["CALENDAR_UPDATE_PENDING_INVITES"]]);
  assert.equal(lua("CalendarGetNumPendingInvites()"), "1");
  assert.equal(lua("CalendarGetNumDayEvents(0, 10)"), "2");
  assert.equal(lua("(CalendarGetDayEvent(0, 10, 1))"), "Archavon", "a pending invite sorts first");
  assert.equal(lua("CalendarGetDayEvent(0, 10, 2)"), "Zul'Aman,20,30,PLAYER,,2,,CREATOR,4,Test,0,1,1,1,");
  assert.equal(lua("CalendarGetDayEvent(0, 11, 1)"), "Gildentreffen,19,30,GUILD_EVENT,,5,,,8,,0,2,1,1,");
  assert.equal(lua("CalendarGetDayEvent(0, 10, 3)"), "nil,0,0,,,0,,,0,,0,0,0,0,");
  assert.equal(lua("CalendarGetNumDayEvents(2, 10)"), "0", "only -1, 0 and 1 are shown months");
  assert.equal(lua("CalendarGetMonth()"), "12,2026,31,3");
  assert.equal(lua("CalendarGetMonth(-12)"), "12,2025,31,2");
  assert.equal(lua("CalendarGetDate()"), "3,12,1,2026");
});

test("raid lockouts: the server's list and its changes are RAID_LOCKOUT events on the reset day", () => {
  const { events, unmodelled, lua, receive } = setup();
  const now = encodeTime({ year: 26, month: 11, day: 0, hour: 18, minute: 0 });
  // Resets on Wednesday 9 Dec 2026, 06:00 (7 days 12 hours on); seconds are cut to whole minutes.
  const toReset = (7 * 24 + 12) * 3600 + 59;
  const guildEvent = encodeTime({ year: 26, month: 11, day: 8, hour: 19, minute: 30 });
  receive(OPCODES.SMSG_CALENDAR_SEND_CALENDAR, new PacketWriter().u32(0)
    .u32(1).u64(4n).cString("Gildentreffen").u32(4).u32(guildEvent).u32(0x400).i32(-1).packedGuid(OTHER)
    .u32(1_796_000_000).u32(now)
    .u32(2).u32(631).u32(1).u32(toReset).u64(0x1234n).u32(603).u32(0).u32(toReset).u64(0x99n)
    .u32(0).u32(0));
  assert.equal(lua("CalendarGetNumDayEvents(0, 9)"), "3");
  assert.equal(lua("(CalendarGetDayEvent(0, 9, 1))"), "Gildentreffen", "the player's and guild events sort first");
  assert.equal(lua("CalendarGetDayEvent(0, 9, 2)"), "Eiskronenzitadelle,6,0,RAID_LOCKOUT,,0,,,1,,2,1,1,0,25 Spieler",
    "a lockout is named by its map, with its difficulty; one with a difficulty has no sequence days (0x5C2030)");
  assert.equal(lua("CalendarGetDayEvent(0, 9, 3)"), "Ulduar,6,0,RAID_LOCKOUT,,0,,,1,,1,1,1,1,10 Spieler");

  // UPDATED: the lockout moves to its new day, with its new time.
  const later = toReset + 7 * 24 * 3600 + 3600;
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_UPDATED, new PacketWriter().u32(now).u32(631).u32(1).u32(toReset).u32(later));
  assert.equal(lua("CalendarGetNumDayEvents(0, 9)"), "2");
  assert.equal(lua("CalendarGetDayEvent(0, 16, 1)"), "Eiskronenzitadelle,7,0,RAID_LOCKOUT,,0,,,1,,2,1,1,0,25 Spieler");
  // On the same day it stays as it is (0x5C3880 moves only a lockout whose day changed).
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_UPDATED, new PacketWriter().u32(now).u32(631).u32(1).u32(later).u32(later + 3600));
  assert.equal(lua("(select(2, CalendarGetDayEvent(0, 16, 1)))"), "7");

  // ADDED: a new lock, counted from the packet's time; the day list is signalled and nothing is pending.
  const listUpdates = named(events, "CALENDAR_UPDATE_EVENT_LIST").length;
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_ADDED, new PacketWriter().u32(now).u32(631).u32(0).u32(toReset).u64(0x1235n));
  assert.equal(named(events, "CALENDAR_UPDATE_EVENT_LIST").length, listUpdates + 1);
  assert.deepEqual(named(events, "CALENDAR_ACTION_PENDING").at(-1), ["CALENDAR_ACTION_PENDING", false]);
  assert.equal(lua("CalendarGetNumDayEvents(0, 9)"), "3");
  assert.equal(lua("CalendarGetDayEvent(0, 9, 2)"), "Eiskronenzitadelle,6,0,RAID_LOCKOUT,,0,,,1,,1,1,1,1,10 Spieler");

  // REMOVED: counted from now; a difficulty or instance of all ones matches any.
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_REMOVED, new PacketWriter().u32(631).u32(0xffffffff).u32(toReset).u64(0xffffffffffffffffn));
  assert.equal(lua("CalendarGetNumDayEvents(0, 9)"), "2", "Ulduar stays");
  assert.equal(lua("CalendarGetNumDayEvents(0, 16)"), "1", "only the reset day is searched");
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_REMOVED, new PacketWriter().u32(631).u32(1).u32(later).u64(0x9n));
  assert.equal(lua("CalendarGetNumDayEvents(0, 16)"), "1", "another instance stays");
  // A map of -1 removes every lockout.
  receive(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_REMOVED, new PacketWriter().u32(0xffffffff));
  assert.equal(lua("CalendarGetNumDayEvents(0, 9)"), "1");
  assert.equal(lua("CalendarGetNumDayEvents(0, 16)"), "0");
  assert.deepEqual(unmodelled, []);
});

test("packed times: the client's encoding, unset fields all ones", () => {
  const time = { year: 26, month: 11, day: 24, hour: 20, minute: 5 };
  assert.deepEqual(decodeTime(encodeTime(time)), time);
  assert.equal((encodeTime(time) >>> 11) & 7, 5, "25 Dec 2026 is a Friday");
  assert.equal((encodeTime(time, -1) >>> 11) & 7, 7);
  assert.deepEqual(decodeTime(0xffffffff), { year: -1, month: -1, day: -1, hour: -1, minute: -1 });
});

test("the game's date and time now: the login date moves on past midnight", async () => {
  const { WorldState, playerFromCharacter } = await import("../src/world/WorldState.ts");
  const world = new WorldState(playerFromCharacter({ guid: 2n, name: "Test", race: 1, classId: 1, gender: 0, level: 80, zone: 12, map: 0 }));
  assert.equal(world.dateTime(), undefined, "nothing before SMSG_LOGIN_SETTIMESPEED");
  world.date = { weekday: 2, day: 1, month: 12, year: 2026 };
  world.setGameTime(23 * 60 + 59, 1 / 60, 0);
  assert.deepEqual(world.dateTime(0), { year: 26, month: 11, day: 0, hour: 23, minute: 59 });
  assert.deepEqual(world.dateTime(120_000), { year: 26, month: 11, day: 1, hour: 0, minute: 1 });
});

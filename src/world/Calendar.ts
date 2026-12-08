// The in-game calendar (3.3.5a): the server's event list, the event the player is creating, its
// invites and the Calendar* Lua functions. Follows Wow.exe build 12340 (CGCalendar, CGCalendarEvent,
// Calendar_Scripts); addresses are cited where each behaviour lives.
//
// Packets as Wow.exe reads and writes them (AzerothCore 3.3.5 CalendarHandler.cpp and CalendarMgr.cpp
// write the same layouts):
//   CMSG_CALENDAR_GET_CALENDAR (empty; OpenCalendar, once per world entry, 0x5BBB40)
//     → SMSG_CALENDAR_SEND_CALENDAR (0x5C29C0): u32 invites, each event u64, invite u64, status u8,
//       rank u8, invite type u8, inviter packed GUID; u32 events, each event u64, title, event type u32,
//       start packed time, flags u32, texture i32, creator packed GUID; then server time, lockouts,
//       raid resets and holidays.
//   CMSG_CALENDAR_EVENT_INVITE (0x5F2070): event u64, moderator invite u64, name, new u8, guild event u8
//     → SMSG_CALENDAR_EVENT_INVITE (0x5BF030): invitee packed GUID, event u64, invite u64, level u8,
//       status u8, invite type u8 (1: a response time u32 follows), clear-pending u8.
//   CMSG_CALENDAR_ADD_EVENT (0x5F1B90): title, description, type u8, repeat u8, max size u32,
//     texture u32, date u32, lockout date u32, flags u32, u32 invites, each packed GUID, status u8,
//     moderator status u8.
//     → SMSG_CALENDAR_EVENT_INVITE_ALERT (0x5C3AB0) for the creator's own invite: event u64, title,
//       start u32, flags u32, event type u32, texture u32, invite u64, status u8, rank u8, creator and
//       inviter packed GUIDs; and SMSG_CALENDAR_SEND_EVENT (0x5BED20, 0x5F2C00): send type u8, creator
//       packed GUID, event u64, title, description, type u8, repeat u8, max size u32, texture u32,
//       flags u32, date u32, lockout date u32, guild u32, u32 invites, each packed GUID, level u8,
//       status u8, moderator status u8, invite type u8, invite u64, response time u32, notes.
//   SMSG_CALENDAR_COMMAND_RESULT (0x6CD380): command u32, event name, name, result u32: a refusal,
//     shown as CALENDAR_UPDATE_ERROR in the client's words.
//   SMSG_CALENDAR_RAID_LOCKOUT_ADDED (0x5C37D0): time u32, map u32, difficulty u32, seconds to reset
//     u32, instance u64; _REMOVED (0x5C07E0): map u32 (-1: every lockout, nothing follows),
//     difficulty u32, seconds to reset u32, instance u64 (all ones match any); _UPDATED (0x5C3880):
//     time u32, map u32, difficulty u32, old and new seconds to reset u32.
//   SMSG_CALENDAR_SEND_NUM_PENDING (0x5B7CE0): u32 pending invites.
// Every packet of the calendar group ends a pending action (0x5C3FE0) unless its clear byte says not.
//
// Times are the client's packed time (WowTime, 0x76CA60): minute 6 bits, hour 5, weekday 3, day-1 6,
// month-1 4, year-2000 5, flags 2; an all-ones field is unset. "Now" is the game time the server sent.
//
// Raid lockouts are events of their own table (s_eventTables[2]) on the day the lock resets, shown as
// RAID_LOCKOUT with the map's name and difficulty. Not modelled: holidays and raid resets, guild events and announcements, arena team events, editing, removing, copying,
// signing up and answering invites, invite notes and the ignore list. Their packets reach `unmodelled`,
// and their Lua functions stay the named "not implemented" error. CalendarAddEvent is a protected
// action (CanPerformAction 19): add-on code may call it only during a click or key press
// (src/ui/ProtectedActions.ts, whose taint is an approximation of Wow.exe's).

import { OPCODES } from "../generated/protocol.ts";
import type { Lua } from "../lua/Lua.ts";
import { PacketReader } from "../net/PacketReader.ts";
import { PacketWriter } from "../net/PacketWriter.ts";
import type { WorldPacket } from "../net/WorldConnection.ts";
import type { UiRuntime } from "../ui/UiRuntime.ts";
import { formatText } from "./Loot.ts";

/** A client time: year since 2000, month and day from 0, -1 where unset (WowTime). */
export interface WowTime { year: number; month: number; day: number; hour: number; minute: number }

export interface CalendarHost {
  readonly session: { on(opcode: number, handler: (packet: WorldPacket) => void): unknown; send(opcode: number, payload: Uint8Array): void };
  emit(event: string, ...args: (string | number | boolean | undefined)[]): void;
  /** A client string by name (FrameScript_GetText); the name itself when absent. */
  text(name: string): string | undefined;
  /** The active player's GUID, or undefined out of the world. */
  player(): bigint | undefined;
  /** The active player's level. */
  level(): number;
  /** The game's date and time now (g_clientGameTime). */
  now(): WowTime | undefined;
  /** Milliseconds of a steady clock (OsGetAsyncTimeMs), for the throttles. */
  clock(): number;
  /** The name the client knows for a GUID. */
  nameOf(guid: bigint): string | undefined;
  /** `then` once the client knows the name (asks the server when it does not). */
  whenNamed(guid: bigint, then: (name: string) => void): void;
  /** A calendar packet the client handles and this one does not. */
  unmodelled?(what: string): void;
  /** Map.dbc's name of a map. */
  mapName?(map: number): string | undefined;
  /** MapDifficulty.dbc's difficulty string (a GlobalStrings key) of a map and difficulty. */
  difficultyKey?(map: number, difficulty: number): string | undefined;
}

interface Invite {
  inviteId: bigint;
  guid: bigint;
  level: number;
  status: number;
  moderatorStatus: number;
  inviteType: number;
  responseTime: number;
  notes: string;
}

/** CGCalendarEvent: the event being created or the one opened. */
class CalendarEvent {
  eventId = 0n;
  title = "";
  description = "";
  type = 0;
  repeatOption = 0;
  maxSize = 100;
  flags = 0;
  isNew = false;
  changed = false;
  creator = 0n;
  moderatorInviteId = 0n;
  textureId = -1;
  date: WowTime = { year: -1, month: -1, day: -1, hour: -1, minute: -1 };
  lockout: WowTime = { year: 0, month: 0, day: 0, hour: 0, minute: 0 };
  guildId = 0;
  invites: Invite[] = [];
  pendingNames = 0;
  /** What to signal once every invitee's name is known (0x5F1B10). */
  signalType = 1;
}

/** CalendarDayEvent: one event in the server's list. */
interface DayEvent {
  eventId: bigint;
  title: string;
  eventType: number;
  start: number;
  /** The event's flags as the server sends them (the client's m_type). */
  type: number;
  textureId: number;
  inviteId: bigint;
  inviteStatus: number;
  /** The player's relation: 0x1 pending invite, 0x2 moderator, 0x4 creator, 0x8 signed up or creator's. */
  flags: number;
  creator: bigint;
  /** A raid lockout (type 0x80): its map (+0x94), difficulty (+0x90) and days in sequence (+0xC8). */
  lockout?: { map: number; difficulty: number; sequenceDays: number };
}

interface PendingInvite { eventId: bigint; inviter: bigint; valid: boolean }

/** CGCalendarEvent's invite sort by status (0x5F1720, s_inviteStatusOrder). */
const INVITE_STATUS_ORDER = [9, 3, 6, 1, 7, 4, 2, 8, 5];
const MONTH_NAMES = ["MONTH_JANUARY", "MONTH_FEBRUARY", "MONTH_MARCH", "MONTH_APRIL", "MONTH_MAY", "MONTH_JUNE", "MONTH_JULY", "MONTH_AUGUST", "MONTH_SEPTEMBER", "MONTH_OCTOBER", "MONTH_NOVEMBER", "MONTH_DECEMBER"];
const WEEKDAY_NAMES = ["WEEKDAY_SUNDAY", "WEEKDAY_MONDAY", "WEEKDAY_TUESDAY", "WEEKDAY_WEDNESDAY", "WEEKDAY_THURSDAY", "WEEKDAY_FRIDAY", "WEEKDAY_SATURDAY"];
/** SMSG_CALENDAR_COMMAND_RESULT's results and the strings Wow.exe shows for them (0x6CD380), with the argument each takes. */
const COMMAND_RESULTS = new Map<number, [string, "count" | "name" | undefined, number?]>([
  [1, ["CALENDAR_ERROR_GUILD_EVENTS_EXCEEDED", "count", 100]], [2, ["CALENDAR_ERROR_EVENTS_EXCEEDED", "count", 30]],
  [3, ["CALENDAR_ERROR_SELF_INVITES_EXCEEDED", undefined]], [4, ["CALENDAR_ERROR_OTHER_INVITES_EXCEEDED", "name"]],
  [5, ["CALENDAR_ERROR_PERMISSIONS", undefined]], [6, ["CALENDAR_ERROR_EVENT_INVALID", undefined]],
  [7, ["CALENDAR_ERROR_NOT_INVITED", undefined]], [8, ["CALENDAR_ERROR_INTERNAL", undefined]],
  [9, ["ERR_GUILD_PLAYER_NOT_IN_GUILD", undefined]], [10, ["CALENDAR_ERROR_ALREADY_INVITED_TO_EVENT_S", "name"]],
  [11, ["PLAYER_NOT_FOUND", undefined]], [12, ["CALENDAR_ERROR_NOT_ALLIED", undefined]],
  [13, ["ERR_IGNORING_YOU_S", "name"]], [14, ["CALENDAR_ERROR_INVITES_EXCEEDED", "count", 100]],
  [16, ["CALENDAR_ERROR_INVALID_DATE", undefined]], [17, ["CALENDAR_ERROR_INVALID_TIME", undefined]],
  [19, ["CALENDAR_ERROR_NEEDS_TITLE", undefined]], [20, ["CALENDAR_ERROR_EVENT_PASSED", undefined]],
  [21, ["CALENDAR_ERROR_EVENT_LOCKED", undefined]], [22, ["CALENDAR_ERROR_DELETE_CREATOR_FAILED", undefined]],
  [24, ["ERR_SYSTEM_DISABLED", undefined]], [25, ["ERR_RESTRICTED_ACCOUNT", undefined]],
  [26, ["CALENDAR_ERROR_ARENA_EVENTS_EXCEEDED", undefined]], [27, ["CALENDAR_ERROR_RESTRICTED_LEVEL", undefined]],
  [28, ["ERR_USER_SQUELCHED", undefined]], [29, ["CALENDAR_ERROR_NO_INVITE", undefined]],
  [36, ["CALENDAR_ERROR_EVENT_WRONG_SERVER", undefined]], [37, ["CALENDAR_ERROR_INVITE_WRONG_SERVER", undefined]],
  [38, ["CALENDAR_ERROR_NO_GUILD_INVITES", undefined]], [39, ["CALENDAR_ERROR_INVALID_SIGNUP", undefined]],
  [40, ["CALENDAR_ERROR_NO_MODERATOR", undefined]],
]);
/** The calendar group's packets this client does not handle (0x5C3FE0 handles them). */
const UNMODELLED = ["SMSG_CALENDAR_FILTER_GUILD", "SMSG_CALENDAR_ARENA_TEAM", "SMSG_CALENDAR_EVENT_INVITE_REMOVED", "SMSG_CALENDAR_EVENT_STATUS",
  "SMSG_CALENDAR_EVENT_INVITE_REMOVED_ALERT",
  "SMSG_CALENDAR_EVENT_INVITE_STATUS_ALERT", "SMSG_CALENDAR_EVENT_REMOVED_ALERT", "SMSG_CALENDAR_EVENT_UPDATED_ALERT",
  "SMSG_CALENDAR_EVENT_MODERATOR_STATUS_ALERT", "SMSG_CALENDAR_EVENT_INVITE_NOTES", "SMSG_CALENDAR_EVENT_INVITE_NOTES_ALERT"] as const;

const INVITE_THROTTLE_MS = 2000;
const ADD_THROTTLE_MS = 5000;
const MAX_INVITES = 100;

// ------------------------------------------------------------------ WowTime helpers

/** WowEncodeTime (0x76CA60): an unset field encodes as all ones; the weekday is the date's. */
export function encodeTime(time: WowTime, weekday = time.year < 0 || time.month < 0 || time.day < 0 ? -1 : weekdayOf(time)): number {
  return ((time.minute & 0x3f) | ((time.hour & 0x1f) << 6) | ((weekday & 7) << 11) | ((time.day & 0x3f) << 14)
    | ((time.month & 0xf) << 20) | ((time.year & 0x1f) << 24)) >>> 0;
}

/** WowDecodeTime (0x76C970). */
export function decodeTime(packed: number): WowTime {
  const field = (shift: number, mask: number) => { const value = (packed >>> shift) & mask; return value === mask ? -1 : value; };
  return { minute: field(0, 0x3f), hour: field(6, 0x1f), day: field(14, 0x3f), month: field(20, 0xf), year: field(24, 0x1f) };
}

function weekdayOf(time: WowTime): number {
  return new Date(Date.UTC(2000 + time.year, time.month, time.day + 1)).getUTCDay();
}

/** WowTime::AddMinutes (0x76C3F0). */
function addMinutes(time: WowTime, minutes: number): WowTime {
  const date = new Date(Date.UTC(2000 + time.year, time.month, time.day + 1, Math.max(0, time.hour), Math.max(0, time.minute) + minutes));
  return { year: date.getUTCFullYear() - 2000, month: date.getUTCMonth(), day: date.getUTCDate() - 1, hour: date.getUTCHours(), minute: date.getUTCMinutes() };
}

/** Seconds to a reset as whole minutes, cut toward zero (Wow.exe divides the signed value by 60). */
function wholeMinutes(seconds: number): number { return Math.trunc((seconds | 0) / 60); }

/** Minutes since 2000 for ordering; unset hours and minutes count as 0. */
function minutesOf(time: WowTime): number {
  return Date.UTC(2000 + time.year, time.month, time.day + 1, Math.max(0, time.hour), Math.max(0, time.minute)) / 60_000;
}

function dayKey(year: number, month: number, day: number): string { return `${year}-${month}-${day}`; }

/** GetDaysInMonth (0x5B7A10): the month's days and its first day's weekday. */
function monthInfo(month: number, year: number): { days: number; weekday: number } {
  return {
    days: new Date(Date.UTC(2000 + year, month + 1, 0)).getUTCDate(),
    weekday: new Date(Date.UTC(2000 + year, month, 1)).getUTCDay(),
  };
}

/** ValidateDate (0x5B7B30): from 24 Nov 2004 to 31 Dec 2030, by day. */
function validDate(year: number, month: number, day: number): boolean {
  const days = Date.UTC(2000 + year, month, day + 1);
  return days >= Date.UTC(2004, 10, 24) && days <= Date.UTC(2030, 11, 31);
}

/** FixCharacterNameCase: the first letter upper case, the rest lower. */
function fixNameCase(name: string): string {
  const letters = [...name];
  return letters.length === 0 ? name : letters[0]!.toUpperCase() + letters.slice(1).join("").toLowerCase();
}

/** ScrubString (0x7E1830): pipes removed, cut at a line break when asked, at most `maxChars - 1` characters. */
function scrub(text: string, maxChars: number, cutAtNewLine: boolean): string {
  let out = text.replaceAll("|", "");
  if (cutAtNewLine) {
    const index = out.search(/\\n|\r|\n/);
    if (index >= 0) out = out.slice(0, index);
  }
  return [...out].slice(0, maxChars - 1).join("");
}

// ------------------------------------------------------------------ the calendar

export class Calendar {
  readonly #host: CalendarHost;
  #current: CalendarEvent | undefined;
  #opened = false;
  #actionPending = false;
  #lastInvite = 0;
  #lastEvent = 0;
  #initialPending = 0;
  readonly #pending: PendingInvite[] = [];
  /** The server's events by day: [0] the player's, [1] guild events and announcements, [2] raid lockouts (s_eventTables). */
  readonly #tables = [new Map<string, DayEvent[]>(), new Map<string, DayEvent[]>(), new Map<string, DayEvent[]>()];
  /** The shown months, the one before to the one after the calendar's month (s_days). */
  readonly #days: DayEvent[][][] = [[], [], []];
  #absMonth = -1;
  #absYear = 4;
  #absMonthDays = 0;

  constructor(host: CalendarHost) {
    this.#host = host;
    const on = (opcode: number, handler: (reader: PacketReader) => boolean | void) => host.session.on(opcode, (packet) => {
      const keep = handler(new PacketReader(packet.payload)) === false;
      if (!keep) this.#setPending(false);
    });
    on(OPCODES.SMSG_CALENDAR_SEND_CALENDAR, (reader) => this.#receiveCalendar(reader));
    on(OPCODES.SMSG_CALENDAR_SEND_EVENT, (reader) => this.#receiveEvent(reader));
    on(OPCODES.SMSG_CALENDAR_EVENT_INVITE, (reader) => this.#receiveInvite(reader));
    on(OPCODES.SMSG_CALENDAR_EVENT_INVITE_ALERT, (reader) => { this.#receiveInviteAlert(reader); return false; });
    on(OPCODES.SMSG_CALENDAR_SEND_NUM_PENDING, (reader) => {
      const before = this.#initialPending;
      this.#initialPending = reader.u32();
      if (this.#initialPending !== before) host.emit("CALENDAR_UPDATE_PENDING_INVITES");
    });
    on(OPCODES.SMSG_CALENDAR_CLEAR_PENDING_ACTION, () => {});
    on(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_ADDED, (reader) => this.#lockoutAdded(reader));
    on(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_REMOVED, (reader) => this.#lockoutRemoved(reader));
    on(OPCODES.SMSG_CALENDAR_RAID_LOCKOUT_UPDATED, (reader) => this.#lockoutUpdated(reader));
    for (const name of UNMODELLED) on(OPCODES[name], () => { host.unmodelled?.(name); });
    // Not part of the group: a refusal leaves through CalendarError, which ends the pending action.
    host.session.on(OPCODES.SMSG_CALENDAR_COMMAND_RESULT, (packet) => {
      const reader = new PacketReader(packet.payload);
      reader.u32();
      reader.cString();
      const name = reader.cString();
      const known = COMMAND_RESULTS.get(reader.u32());
      if (!known) return;
      const [key, argument, count] = known;
      this.#error(key, argument === "name" ? name : argument === "count" ? count : undefined);
    });
  }

  // ---------------------------------------------------------------- Lua

  /** `classOf` answers an invitee's class for CalendarEventGetInvite. */
  install(runtime: UiRuntime, classOf?: (guid: bigint) => { name: string; file: string } | undefined): void {
    const fn = (name: string, body: (vm: Lua) => number) => runtime.setGlobalFunction(name, body);
    const host = this.#host;
    const isNumber = (vm: Lua, index: number) => vm.toNumber(index) !== undefined;
    const pushDate = (vm: Lua, time: WowTime) => {
      vm.pushNumber(weekdayOf(time) + 1); vm.pushNumber(time.month + 1); vm.pushNumber(time.day + 1); vm.pushNumber(time.year + 2000);
      return 4;
    };
    const pushMonth = (vm: Lua, month: number, year: number) => {
      const info = monthInfo(month, year);
      vm.pushNumber(month + 1); vm.pushNumber(year + 2000); vm.pushNumber(info.days); vm.pushNumber(info.weekday + 1);
      return 4;
    };
    const editable = () => this.#current !== undefined && (this.#current.flags & 0x40 ? false : this.#isModerator(this.#current));

    // 0x5BD7E0: asks the server once per world entry.
    fn("OpenCalendar", () => { if (!this.#opened) this.#getCalendar(); return 0; });
    fn("CalendarIsActionPending", (vm) => { vm.pushBoolean(this.#actionPending); return 1; });
    // 0x5B8160: the game's date now.
    fn("CalendarGetDate", (vm) => { const now = host.now(); return now ? pushDate(vm, now) : 0; });
    fn("CalendarGetMonthNames", (vm) => { for (const name of MONTH_NAMES) vm.pushString(host.text(name) ?? name); return 12; });
    fn("CalendarGetWeekdayNames", (vm) => { for (const name of WEEKDAY_NAMES) vm.pushString(host.text(name) ?? name); return 7; });
    fn("CalendarGetMinDate", (vm) => pushDate(vm, { year: 4, month: 10, day: 23, hour: 0, minute: 0 }));
    fn("CalendarGetMaxDate", (vm) => pushDate(vm, { year: 30, month: 11, day: 30, hour: 23, minute: 59 }));
    fn("CalendarGetMaxCreateDate", (vm) => { const max = this.#maxCreateDate(); return max ? pushDate(vm, max) : 0; });
    fn("CalendarGetNumPendingInvites", (vm) => {
      vm.pushNumber(Math.max(this.#pending.filter((each) => each.inviter !== 0n).length, this.#initialPending));
      return 1;
    });
    // 0x5B99F0: the calendar's month moved by `offset` months.
    fn("CalendarGetMonth", (vm) => { const { month, year } = this.#month(Math.trunc(vm.toNumber(1) ?? 0)); return pushMonth(vm, month, year); });
    fn("CalendarGetAbsMonth", (vm) => {
      if (!isNumber(vm, 1)) return vm.raise("Usage: CalendarGetAbsMonth(month[, year])");
      const year = isNumber(vm, 2) ? Math.trunc(vm.toNumber(2)!) - 2000 : this.#absYearOrNow();
      const clamped = this.#clampAbs(Math.trunc(vm.toNumber(1)!) - 1, year);
      return pushMonth(vm, clamped.month, clamped.year);
    });
    // 0x5C43B0: shows another month; the day lists follow and CALENDAR_UPDATE_EVENT_LIST fires at once.
    fn("CalendarSetAbsMonth", (vm) => {
      if (!isNumber(vm, 1)) return vm.raise("Usage: CalendarSetAbsMonth(month[, year])");
      const year = isNumber(vm, 2) ? Math.trunc(vm.toNumber(2)!) - 2000 : this.#absYearOrNow();
      const clamped = this.#clampAbs(Math.trunc(vm.toNumber(1)!) - 1, year);
      this.#setAbs(clamped.month, clamped.year);
      this.#updateDisplayList(true);
      return 0;
    });
    fn("CalendarSetMonth", (vm) => {
      if (!isNumber(vm, 1)) return vm.raise("Usage: CalendarSetMonth(offsetMonths)");
      const { month, year } = this.#month(Math.trunc(vm.toNumber(1)!));
      this.#setAbs(month, year);
      this.#updateDisplayList(true);
      return 0;
    });
    // 0x5B9BF0 and 0x5C1070: the events of a day of the shown months (offset -1, 0 or 1).
    fn("CalendarGetNumDayEvents", (vm) => {
      if (!isNumber(vm, 1) || !isNumber(vm, 2)) return vm.raise("Usage: CalendarGetNumDayEvents([-1,0,1], monthDay)");
      vm.pushNumber(this.#dayList(Math.trunc(vm.toNumber(1)!), Math.trunc(vm.toNumber(2)!) - 1)?.length ?? 0);
      return 1;
    });
    fn("CalendarGetDayEvent", (vm) => {
      if (!isNumber(vm, 1) || !isNumber(vm, 2) || !isNumber(vm, 3)) return vm.raise("Usage: CalendarGetDayEvent([-1.0.1], monthDay, index)");
      const event = this.#dayList(Math.trunc(vm.toNumber(1)!), Math.trunc(vm.toNumber(2)!) - 1)?.[Math.trunc(vm.toNumber(3)!) - 1];
      if (!event) {
        for (const value of [undefined, 0, 0, "", "", 0, "", "", 0, "", 0, 0, 0, 0, ""]) vm.push(value);
        return 15;
      }
      const start = decodeTime(event.start);
      const lockout = event.lockout;
      if (lockout) {
        // 0x5C1070 for type 0x280: Map.dbc's name, no invite, the difficulty and MapDifficulty's name (0x634950).
        const key = host.difficultyKey?.(lockout.map, lockout.difficulty);
        const values = [host.mapName?.(lockout.map) ?? "", start.hour, start.minute, calendarType(event.type), "", 0, "", "", 1, "",
          lockout.difficulty + 1, 1, 1, lockout.sequenceDays, key ? host.text(key) ?? key : ""];
        for (const value of values) vm.push(value);
        return 15;
      }
      const creator = host.nameOf(event.creator);
      if (creator === undefined && event.creator !== 0n) host.whenNamed(event.creator, () => {});
      // Holidays and raid resets are not in the list, so title, texture and difficulty are the event's own.
      const values = [event.title, start.hour, start.minute, calendarType(event.type), "", event.eventType + 1, "",
        event.flags & 0x4 ? "CREATOR" : event.flags & 0x2 ? "MODERATOR" : "", event.inviteStatus + 1, creator ?? "", 0,
        (event.type & 0x400) && (event.flags & 0x8) ? 2 : 1, 1, 1, ""];
      for (const value of values) vm.push(value);
      return 15;
    });

    // The event being made: CalendarNewEvent (0x5BBE50) and its setters (0x5BB210 onwards).
    fn("CalendarNewEvent", () => { this.#newPlayerEvent(); return 0; });
    fn("CalendarCloseEvent", () => 0);
    fn("CalendarEventSetTitle", (vm) => {
      const title = vm.toString(1);
      const event = this.#current;
      if (title !== undefined && event && editable() && title !== event.title) { event.title = scrub(title, 32, true); event.changed = true; }
      return 0;
    });
    fn("CalendarEventSetDescription", (vm) => {
      const description = vm.toString(1);
      const event = this.#current;
      if (description !== undefined && event && editable() && description !== event.description) { event.description = scrub(description, 256, false); event.changed = true; }
      return 0;
    });
    fn("CalendarEventSetType", (vm) => {
      const type = vm.toNumber(1);
      const event = this.#current;
      if (type === undefined || !event || !editable()) return 0;
      const value = Math.trunc(type - 1) >>> 0;
      if (value < 5 && value !== event.type) { event.type = value; event.changed = true; }
      return 0;
    });
    fn("CalendarEventSetRepeatOption", (vm) => {
      const option = vm.toNumber(1);
      const event = this.#current;
      if (option === undefined || !event || !editable()) return 0;
      const value = Math.trunc(option - 1) >>> 0;
      if (value < 4 && value !== event.repeatOption) { event.repeatOption = value; event.changed = true; }
      return 0;
    });
    fn("CalendarEventSetSize", (vm) => {
      const size = vm.toNumber(1);
      const event = this.#current;
      if (size === undefined || !event || !editable()) return 0;
      const value = Math.trunc(size) >>> 0;
      if (!(event.flags & 0x440) && value > 1 && value !== event.maxSize) { event.maxSize = value; event.changed = true; }
      return 0;
    });
    // 0x5BB4A0 and 0x5BB5A0: a refused date or time is CALENDAR_ERROR_INVALID_DATE / _TIME.
    fn("CalendarEventSetDate", (vm) => {
      if (!isNumber(vm, 1) || !isNumber(vm, 2) || !isNumber(vm, 3)) return vm.raise("Usage: CalendarEventSetDate(month, day, year)");
      const month = (Math.trunc(vm.toNumber(1)!) - 1) >>> 0, day = (Math.trunc(vm.toNumber(2)!) - 1) >>> 0;
      let year = (Math.trunc(vm.toNumber(3)!) - 2000) >>> 0;
      const event = this.#current;
      let ok = false;
      if (event && editable() && month < 12 && day < 32) {
        if (year >= 2000) year -= 2000;
        if (year <= 31) {
          if (month !== event.date.month || day !== event.date.day || year !== event.date.year) event.changed = true;
          event.date = { ...event.date, month, day, year };
          ok = true;
        }
      }
      if (!ok) this.#error("CALENDAR_ERROR_INVALID_DATE");
      return 0;
    });
    fn("CalendarEventSetTime", (vm) => {
      if (!isNumber(vm, 1) || !isNumber(vm, 2)) return vm.raise("Usage: CalendarEventSetTime(hour, minute)");
      const hour = Math.trunc(vm.toNumber(1)!) >>> 0, minute = Math.trunc(vm.toNumber(2)!) >>> 0;
      const event = this.#current;
      let ok = false;
      if (event && editable()) {
        if (hour !== event.date.hour || minute !== event.date.minute) event.changed = true;
        if (hour < 24 && minute < 60) { event.date = { ...event.date, hour, minute }; ok = true; }
      }
      if (!ok) this.#error("CALENDAR_ERROR_INVALID_TIME");
      return 0;
    });
    fn("CalendarEventCanEdit", (vm) => { vm.pushBoolean(editable()); return 1; });
    fn("CalendarEventIsModerator", (vm) => { vm.pushBoolean(this.#current !== undefined && this.#isModerator(this.#current)); return 1; });
    fn("CalendarEventHaveSettingsChanged", (vm) => { vm.pushBoolean(this.#current?.changed ?? false); return 1; });
    fn("CalendarEventGetNumInvites", (vm) => { vm.pushNumber(this.#current?.invites.length ?? 0); return 1; });
    // 0x5BA220: name, level, class name and file, status, moderator status, is the player, invite type, notes.
    fn("CalendarEventGetInvite", (vm) => {
      if (!isNumber(vm, 1)) return vm.raise("Usage: CalendarEventGetInvite(index)");
      const invite = this.#current?.invites[Math.trunc(vm.toNumber(1)!) - 1];
      if (!invite) {
        vm.pushNil(); vm.pushNumber(0); vm.pushNil(); vm.pushNil(); vm.pushNil(); vm.pushNil(); vm.pushBoolean(false); vm.pushNumber(0); vm.pushNil();
        return 9;
      }
      const klass = classOf?.(invite.guid);
      vm.pushString(host.nameOf(invite.guid) ?? ""); vm.pushNumber(invite.level);
      vm.pushString(klass?.name ?? ""); vm.pushString(klass?.file ?? "");
      vm.pushNumber(invite.status + 1);
      vm.pushString(invite.moderatorStatus === 1 ? "MODERATOR" : invite.moderatorStatus === 2 ? "CREATOR" : "");
      vm.pushBoolean(invite.guid === host.player()); vm.pushNumber(invite.inviteType + 1); vm.pushString(invite.notes);
      return 9;
    });
    fn("CalendarCanSendInvite", (vm) => { vm.pushBoolean(!this.#actionPending && !this.#throttled(this.#lastInvite, INVITE_THROTTLE_MS)); return 1; });
    fn("CalendarCanAddEvent", (vm) => { vm.pushBoolean(!this.#actionPending && !this.#throttled(this.#lastEvent, ADD_THROTTLE_MS)); return 1; });
    fn("CalendarEventInvite", (vm) => { const name = vm.toString(1); if (name !== undefined) this.#invite(name); return 0; });
    // 0x5BCC70: a protected action (CanPerformAction 19): add-on code only inside a hardware event.
    fn("CalendarAddEvent", () => { if (runtime.protectedActions.canPerform(19, "CalendarAddEvent")) this.#addEvent(); return 0; });
  }

  // ---------------------------------------------------------------- actions

  /** CGCalendar::GetCalendar (0x5BBB40). */
  #getCalendar(): void {
    this.#host.session.send(OPCODES.CMSG_CALENDAR_GET_CALENDAR, new Uint8Array());
    this.#opened = true;
  }

  /** CGCalendar::CreatePlayerEvent (0x5BBE50) and the event's constructor (0x5F2A20). */
  #newPlayerEvent(): void {
    const player = this.#host.player();
    if (player === undefined) return;
    const event = new CalendarEvent();
    event.creator = player;
    event.flags |= 0x1;
    event.invites = [{ inviteId: 0n, guid: player, level: this.#host.level(), status: 3, moderatorStatus: 2, inviteType: 0, responseTime: 0, notes: "" }];
    event.moderatorInviteId = 1n;
    event.isNew = true;
    this.#current = event;
    this.#host.emit("CALENDAR_UPDATE_INVITE_LIST", true);
  }

  /** CGCalendar::Invite (0x5BC360) and CGCalendarEvent::Invite (0x5F2070). */
  #invite(name: string): void {
    const event = this.#current;
    if (this.#actionPending || !event || !this.#isModerator(event)) return;
    if (this.#throttled(this.#lastInvite, INVITE_THROTTLE_MS)) return this.#error("CALENDAR_ERROR_INVITE_THROTTLED");
    if (event.flags & 0x40) return this.#error("CALENDAR_ERROR_INVITES_DISABLED");
    if (event.invites.length >= MAX_INVITES) return this.#error("CALENDAR_ERROR_INVITES_EXCEEDED", MAX_INVITES);
    const fixed = fixNameCase(name);
    if (event.invites.some((each) => this.#host.nameOf(each.guid) === fixed)) return this.#error("CALENDAR_ERROR_ALREADY_INVITED_TO_EVENT_S", fixed);
    this.#host.session.send(OPCODES.CMSG_CALENDAR_EVENT_INVITE, new PacketWriter().u64(event.eventId).u64(event.moderatorInviteId)
      .cString(fixed).u8(event.isNew ? 1 : 0).u8(event.flags & 0x400 ? 1 : 0).toUint8Array());
    this.#lastInvite = this.#host.clock();
    this.#setPending(true);
  }

  /** CGCalendar::AddEvent (0x5BBD60) and CGCalendarEvent::AddEvent (0x5F1B90). */
  #addEvent(): void {
    if (this.#actionPending) return;
    const event = this.#current;
    if (!event) return this.#error("CALENDAR_ERROR_INTERNAL");
    if (this.#throttled(this.#lastEvent, ADD_THROTTLE_MS)) return this.#error("CALENDAR_ERROR_EVENT_THROTTLED");
    if (!this.#validCreateDate(event.date) || !event.isNew) return;
    if (!event.title) return this.#error("CALENDAR_ERROR_NEEDS_TITLE");
    if (event.flags & 0x440) return this.#error("ERR_GUILD_PLAYER_NOT_IN_GUILD");
    if (!event.maxSize) return;
    if (event.maxSize > MAX_INVITES) return this.#error("CALENDAR_ERROR_INVITES_EXCEEDED", MAX_INVITES);
    const { date } = event;
    if (date.hour === -1 || date.minute === -1) return this.#error("CALENDAR_ERROR_INVALID_TIME");
    if (date.month === -1 || date.day === -1 || date.year === -1) return this.#error("CALENDAR_ERROR_INVALID_DATE");
    const now = this.#host.now();
    if (!now || minutesOf(date) <= minutesOf(now)) return this.#error("CALENDAR_ERROR_EVENT_TIME_PASSED");
    const writer = new PacketWriter().cString(event.title).cString(event.description).u8(event.type).u8(event.repeatOption)
      .u32(event.maxSize).u32(event.textureId >>> 0).u32(encodeTime(date, -1)).u32(encodeTime(event.lockout, 0)).u32(event.flags);
    writer.u32(event.invites.length);
    for (const invite of event.invites) writer.packedGuid(invite.guid).u8(invite.status).u8(invite.moderatorStatus);
    this.#host.session.send(OPCODES.CMSG_CALENDAR_ADD_EVENT, writer.toUint8Array());
    this.#lastEvent = this.#host.clock();
    this.#setPending(true);
  }

  // ---------------------------------------------------------------- packets

  /** PH_SMSG_CALENDAR_SEND_CALENDAR (0x5C29C0); raid resets and holidays are not read. */
  #receiveCalendar(reader: PacketReader): void {
    this.#initialPending = 0;
    this.#pending.length = 0;
    const invites = new Map<bigint, { inviteId: bigint; status: number; rank: number; inviteType: number; inviter: bigint; pending: PendingInvite }>();
    let count = reader.u32();
    for (let index = 0; index < count; index++) {
      const eventId = reader.u64(), inviteId = reader.u64(), status = reader.u8(), rank = reader.u8(), inviteType = reader.u8();
      const inviter = reader.packedGuid();
      const pending = { eventId, inviter, valid: false };
      this.#pending.push(pending);
      if (!invites.has(eventId)) invites.set(eventId, { inviteId, status, rank, inviteType, inviter, pending });
    }
    for (const table of this.#tables) table.clear();
    const player = this.#host.player();
    const now = this.#host.now();
    const events = reader.u32();
    for (let index = 0; index < events; index++) {
      const eventId = reader.u64(), title = reader.cString(), eventType = reader.u32(), start = reader.u32(), type = reader.u32();
      const textureId = reader.i32();
      const creator = reader.packedGuid();
      const event: DayEvent = { eventId, title, eventType, start, type, textureId, inviteId: 0n, inviteStatus: 0, flags: player !== undefined && creator === player ? 0x4 : 0, creator: 0n };
      if (type & 0x40) {
        event.creator = creator;
        this.#insert(event, (type & 0x440) !== 0 ? 1 : 0);
        continue;
      }
      const invite = invites.get(eventId);
      if (invite) {
        event.inviteStatus = invite.status;
        event.inviteId = invite.inviteId;
        if (invite.rank) {
          event.flags |= 0x2;
          if (invite.rank === 2) event.flags |= 0x4;
        }
        if (invite.inviteType === 1) { event.flags |= 0x8; event.creator = creator; } else event.creator = invite.inviter;
        if (!invite.status && now && minutesOf(decodeTime(start)) > minutesOf(now) && !(type & 0x10)) {
          event.flags |= 0x1;
          invite.pending.valid = true;
        } else this.#dropPending(invite.pending);
      } else {
        if (!(type & 0x400)) continue;
        event.flags |= 0x8;
        event.creator = creator;
        event.inviteStatus = 7;
      }
      this.#insert(event, (type & 0x440) !== 0 ? 1 : 0);
      if (event.creator !== 0n && this.#host.nameOf(event.creator) === undefined) this.#host.whenNamed(event.creator, () => {});
    }
    for (const pending of [...this.#pending]) if (!pending.valid || pending.inviter === 0n) this.#dropPending(pending);
    // The server's time (unix seconds) and game time; each lockout resets that many seconds after it (0x5C316F).
    reader.u32();
    const sent = decodeTime(reader.u32());
    const lockouts = reader.u32();
    for (let index = 0; index < lockouts; index++) {
      const map = reader.u32(), difficulty = reader.u32(), seconds = reader.u32();
      this.#addLockout(map, difficulty, reader.u64(), addMinutes(sent, wholeMinutes(seconds)));
    }
    count = this.#pending.length;
    this.#updateDisplayList(true);
    if (count) this.#host.emit("CALENDAR_UPDATE_PENDING_INVITES");
  }

  /** CGCalendar::ProcessGetEvent (0x5BED20) and CGCalendarEvent::ProcessGetEvent (0x5F2C00). */
  #receiveEvent(reader: PacketReader): void {
    const player = this.#host.player();
    if (player === undefined) return;
    const sendType = reader.u8();
    const event = new CalendarEvent();
    event.creator = reader.packedGuid();
    event.eventId = reader.u64();
    event.title = reader.cString();
    event.description = reader.cString();
    event.type = reader.u8();
    event.repeatOption = reader.u8();
    event.maxSize = reader.u32();
    event.textureId = reader.i32();
    event.flags = reader.u32();
    event.date = decodeTime(reader.u32());
    event.lockout = decodeTime(reader.u32());
    event.guildId = reader.u32();
    const count = reader.u32();
    let status = -1;
    for (let index = 0; index < count; index++) {
      const guid = reader.packedGuid();
      const level = reader.u8(), inviteStatus = reader.u8(), moderatorStatus = reader.u8(), inviteType = reader.u8();
      const inviteId = reader.u64(), responseTime = reader.u32();
      const notes = reader.cString();
      if (guid === player) {
        status = inviteStatus;
        if (moderatorStatus) event.moderatorInviteId = inviteId;
      }
      event.invites.push({ inviteId, guid, level, status: inviteStatus, moderatorStatus, inviteType, responseTime, notes });
      this.#awaitName(event, guid);
    }
    if (status === -1 && event.flags & 0x400) status = 7;
    this.#current = event;
    if (!event.pendingNames) this.#sortInvites(event);
    if (!status && minutesOf(event.date) > minutesOf(this.#host.now() ?? event.date) && !this.#pending.some((each) => each.eventId === event.eventId)) {
      const day = this.#tables[event.flags & 0x440 ? 1 : 0]!.get(dayKey(event.date.year, event.date.month, event.date.day))?.find((each) => each.eventId === event.eventId);
      if (day) day.flags |= 0x1;
      this.#pending.push({ eventId: event.eventId, inviter: day?.creator ?? 0n, valid: true });
      this.#host.emit("CALENDAR_UPDATE_PENDING_INVITES");
    }
    if (sendType === 1 || sendType === 2) {
      if (event.pendingNames) event.signalType = sendType === 1 ? 2 : 3;
      else this.#host.emit("CALENDAR_NEW_EVENT", sendType === 2);
      return;
    }
    if (event.pendingNames) event.signalType = 4;
    else this.#host.emit("CALENDAR_OPEN_EVENT", calendarType(event.flags));
  }

  /** CGCalendar::ProcessInvite (0x5BF030): an invite the server made; the event's own list gets it. */
  #receiveInvite(reader: PacketReader): boolean {
    const guid = reader.packedGuid();
    const eventId = reader.u64(), inviteId = reader.u64(), level = reader.u8(), status = reader.u8(), inviteType = reader.u8();
    const responseTime = inviteType === 1 ? reader.u32() : 0;
    const clear = reader.u8() !== 0;
    const event = this.#current;
    if (inviteType === 1) {
      const tables = event && eventId === event.eventId
        ? [this.#tables[event.flags & 0x440 ? 1 : 0]!.get(dayKey(event.date.year, event.date.month, event.date.day)) ?? []]
        : [...this.#tables[1]!.values()];
      for (const list of tables) {
        const day = list.find((each) => each.eventId === eventId);
        if (!day) continue;
        day.inviteId = inviteId;
        day.inviteStatus = status;
        this.#host.emit("CALENDAR_UPDATE_EVENT_LIST");
        if (!(event && eventId === event.eventId)) return clear;
        break;
      }
    }
    if (event && eventId === event.eventId) this.#addInvite(event, { inviteId, guid, level, status, moderatorStatus: 0, inviteType, responseTime, notes: "" });
    return clear;
  }

  /** CGCalendar::ProcessInviteAlert (0x5C3AB0): the player was invited, or made an event; it joins the list. */
  #receiveInviteAlert(reader: PacketReader): void {
    const player = this.#host.player();
    if (player === undefined) return;
    const eventId = reader.u64(), title = reader.cString(), start = reader.u32(), type = reader.u32(), eventType = reader.u32();
    const textureId = reader.i32(), inviteId = reader.u64(), inviteStatus = reader.u8(), rank = reader.u8();
    const creator = reader.packedGuid(), inviter = reader.packedGuid();
    const event: DayEvent = { eventId, title, eventType, start, type, textureId, inviteId, inviteStatus, flags: 0, creator: inviter };
    let pending = false;
    if (inviteStatus === 7 || inviteStatus === 6) {
      event.creator = creator;
      event.flags = 0x8;
    } else if (!inviteStatus && !(type & 0x40)) {
      pending = true;
      event.flags = 0x1;
    }
    if (rank) event.flags |= 0x2;
    if (creator === player || rank === 2) event.flags |= 0x4;
    this.#insert(event, (type & 0x440) !== 0 ? 1 : 0);
    if (pending) {
      this.#pending.push({ eventId, inviter: event.creator, valid: true });
      this.#host.emit("CALENDAR_UPDATE_PENDING_INVITES");
    }
    this.#updateDisplayList(true);
  }

  // ---------------------------------------------------------------- state

  /** CGCalendarEvent::AddInvite (0x5F32B0): CALENDAR_UPDATE_INVITE_LIST once the invitee's name is known. */
  #addInvite(event: CalendarEvent, invite: Invite): void {
    if (invite.guid === this.#host.player() && invite.inviteType !== 1) invite.moderatorStatus = 2;
    event.invites.push(invite);
    this.#awaitName(event, invite.guid);
    if (event.pendingNames) {
      event.signalType = 0;
      return;
    }
    this.#sortInvites(event);
    this.#host.emit("CALENDAR_UPDATE_INVITE_LIST");
  }

  /** Counts a name the client does not know yet; when the last arrives the event signals (0x5F1B10). */
  #awaitName(event: CalendarEvent, guid: bigint): void {
    if (this.#host.nameOf(guid) !== undefined) return;
    event.pendingNames++;
    this.#host.whenNamed(guid, () => {
      if (event.pendingNames) event.pendingNames--;
      if (event.pendingNames || this.#current !== event) return;
      this.#sortInvites(event);
      const signals: [string, ...(string | boolean)[]][] = [["CALENDAR_UPDATE_INVITE_LIST"], ["CALENDAR_UPDATE_INVITE_LIST", true],
        ["CALENDAR_NEW_EVENT", false], ["CALENDAR_NEW_EVENT", true], ["CALENDAR_OPEN_EVENT", calendarType(event.flags)]];
      const signal = signals[event.signalType];
      if (signal) this.#host.emit(...signal);
    });
  }

  /** The invite list by status, then by name (the default sort, 0x5F1980 with criterion 3). */
  #sortInvites(event: CalendarEvent): void {
    const name = (guid: bigint) => this.#host.nameOf(guid);
    event.invites.sort((left, right) => {
      const result = (INVITE_STATUS_ORDER[left.status] ?? 0) - (INVITE_STATUS_ORDER[right.status] ?? 0);
      if (result) return result;
      const a = name(left.guid), b = name(right.guid);
      return a !== undefined && b !== undefined ? a.toLowerCase().localeCompare(b.toLowerCase()) : 0;
    });
  }

  /** PH_SMSG_CALENDAR_RAID_LOCKOUT_ADDED (0x5C37D0): the lock resets that many seconds after the packet's time. */
  #lockoutAdded(reader: PacketReader): void {
    const sent = decodeTime(reader.u32());
    const map = reader.u32(), difficulty = reader.u32(), seconds = reader.u32();
    this.#addLockout(map, difficulty, reader.u64(), addMinutes(sent, wholeMinutes(seconds)));
    this.#updateDisplayList(true);
  }

  /** PH_SMSG_CALENDAR_RAID_LOCKOUT_REMOVED (0x5C07E0): the lockouts of a map on the day it resets, counted from now. */
  #lockoutRemoved(reader: PacketReader): void {
    const map = reader.i32();
    const table = this.#tables[2]!;
    if (map < 0) table.clear();
    else {
      const difficulty = reader.u32(), seconds = reader.u32(), instance = reader.u64();
      const now = this.#host.now();
      if (now) {
        const day = addMinutes(now, wholeMinutes(seconds));
        this.#removeLockouts(dayKey(day.year, day.month, day.day), (event) => event.lockout!.map === map
          && (difficulty === 0xffffffff || event.lockout!.difficulty === difficulty)
          && (instance === 0xffffffffffffffffn || event.eventId === instance));
      }
    }
    this.#updateDisplayList(true);
  }

  /** PH_SMSG_CALENDAR_RAID_LOCKOUT_UPDATED (0x5C3880): a lockout whose reset day changed moves to its new time. */
  #lockoutUpdated(reader: PacketReader): void {
    const sent = decodeTime(reader.u32());
    const map = reader.u32(), difficulty = reader.u32();
    const before = addMinutes(sent, wholeMinutes(reader.u32())), after = addMinutes(sent, wholeMinutes(reader.u32()));
    const from = dayKey(before.year, before.month, before.day), to = dayKey(after.year, after.month, after.day);
    if (from !== to) {
      const moved = this.#removeLockouts(from, (event) => event.lockout!.map === map && event.lockout!.difficulty === difficulty);
      for (const event of moved) { event.start = encodeTime(after); this.#insert(event, 2); }
    }
    this.#updateDisplayList(true);
  }

  /** CreateRaidLockoutEvent (0x5C2350): type 0x80, the instance in the event's id, no title; a difficulty is read as an end time by
   * InsertEvent (0x5C2030), which leaves a lockout with a difficulty on its day with no sequence days. */
  #addLockout(map: number, difficulty: number, instance: bigint, reset: WowTime): void {
    this.#insert({
      eventId: instance, title: "", eventType: -1, start: encodeTime(reset), type: 0x80, textureId: -1, inviteId: 0n, inviteStatus: 0,
      flags: 0, creator: 0n, lockout: { map, difficulty, sequenceDays: difficulty === 0 ? 1 : 0 },
    }, 2);
  }

  /** The lockouts of a day that `matches` takes, removed from the lockout table. */
  #removeLockouts(key: string, matches: (event: DayEvent) => boolean): DayEvent[] {
    const table = this.#tables[2]!;
    const list = table.get(key) ?? [];
    const removed = list.filter((event) => event.lockout && matches(event));
    const kept = list.filter((event) => !removed.includes(event));
    if (kept.length) table.set(key, kept); else table.delete(key);
    return removed;
  }

  /** CGCalendar::InsertEvent (0x5C2030) for a one-day event. */
  #insert(event: DayEvent, table: number): void {
    const start = decodeTime(event.start);
    const key = dayKey(start.year, start.month, start.day);
    const map = this.#tables[table]!;
    const list = map.get(key) ?? [];
    list.push(event);
    map.set(key, list);
  }

  #dropPending(pending: PendingInvite): void {
    const index = this.#pending.indexOf(pending);
    if (index >= 0) this.#pending.splice(index, 1);
  }

  /** CGCalendar::UpdateDisplayList (0x5BFF30): the three shown months' day lists, sorted. */
  #updateDisplayList(signal: boolean): void {
    if (!this.#absMonthDays) {
      const now = this.#host.now();
      let month = now?.month ?? 10, year = now?.year ?? 4;
      if (year >= 30) year = 30;
      else if (year <= 4) { year = 4; if (month <= 10) month = 10; }
      this.#setAbs(month, year);
    }
    // QSortEvents names a lockout by its map (0x5BFEA4).
    const title = (event: DayEvent) => (event.lockout ? this.#host.mapName?.(event.lockout.map) ?? "" : event.title);
    let month = (this.#absMonth + 11) % 12;
    let year = month === 11 ? this.#absYear - 1 : this.#absYear;
    for (let shown = 0; shown < 3; shown++) {
      const days: DayEvent[][] = [];
      for (let day = 0; day < 31; day++) {
        const list = this.#tables.flatMap((table) => table.get(dayKey(year, month, day)) ?? []);
        days.push(list.sort((left, right) => compareDayEvents(left, right, title)));
      }
      this.#days[shown] = days;
      month = (month + 1) % 12;
      if (!month && ++year >= 31) break;
    }
    if (signal) this.#host.emit("CALENDAR_UPDATE_EVENT_LIST");
  }

  /** CGCalendar::GetDayEvent (0x5B91A0): a day of the shown months, when the date is valid. */
  #dayList(offset: number, day: number): DayEvent[] | undefined {
    if (offset < -1 || offset > 1 || day < 0 || day >= 31) return undefined;
    const { month, year } = this.#month(offset);
    if (!validDate(year, month, day)) return undefined;
    return this.#days[offset + 1]?.[day] ?? [];
  }

  /** CGCalendar::GetMonth (0x5B8EC0): the calendar's month (or now's) moved by `offset` months. */
  #month(offset: number): { month: number; year: number } {
    const now = this.#host.now();
    let month = this.#absMonthDays ? this.#absMonth : now?.month ?? 0;
    let year = this.#absMonthDays ? this.#absYear : now?.year ?? 4;
    if (offset) {
      year += Math.trunc(offset / 12);
      month += offset % 12;
      if (month >= 12) { year++; month -= 12; } else if (month < 0) { year--; month += 12; }
    }
    if (year >= 30) year = 30;
    if (year <= 4) { year = 4; if (month <= 10) month = 10; }
    return { month, year };
  }

  /** CGCalendar::ClampAbsMonthDay (0x5B8F70): five years either side of now, 2004 to 2030. */
  #clampAbs(month: number, year: number): { month: number; year: number } {
    const nowYear = this.#host.now()?.year ?? 4;
    let out = Math.min(Math.max(year, nowYear - 5), nowYear + 5);
    if (out >= 30) out = 30;
    if (out < 4) out = 4;
    return { month: Math.abs(month % 12), year: out };
  }

  #absYearOrNow(): number {
    if (this.#absYear < 0) this.#absYear = Math.max(this.#host.now()?.year ?? 4, 4);
    return this.#absYear;
  }

  #setAbs(month: number, year: number): void {
    this.#absMonth = month;
    this.#absYear = year;
    this.#absMonthDays = monthInfo(month, year).days;
  }

  /** GameCalendarGetMaxCreateDate (0x5B7A80): the last day of this month a year on, 23:59. */
  #maxCreateDate(): WowTime | undefined {
    const now = this.#host.now();
    if (!now) return undefined;
    const last = new Date(Date.UTC(2000 + now.year + Math.trunc((now.month + 13) / 12), (now.month + 13) % 12, 0));
    return { year: Math.min(last.getUTCFullYear() - 2000, 31), month: last.getUTCMonth(), day: last.getUTCDate() - 1, hour: 23, minute: 59 };
  }

  /** CGCalendar::ValidateCreateDate (0x5B7C00): from today to the last creatable day, by day. */
  #validCreateDate(date: WowTime): boolean {
    if (date.year < 0 || date.month < 0 || date.day < 0 || !validDate(date.year, date.month, date.day)) return false;
    const now = this.#host.now(), max = this.#maxCreateDate();
    if (!now || !max) return false;
    const day = Date.UTC(2000 + date.year, date.month, date.day + 1);
    return day >= Date.UTC(2000 + now.year, now.month, now.day + 1) && day <= Date.UTC(2000 + max.year, max.month, max.day + 1);
  }

  /** CGCalendarEvent::IsModerator (0x5F1B30). */
  #isModerator(event: CalendarEvent): boolean {
    return event.moderatorInviteId !== 0n || event.creator === this.#host.player();
  }

  #throttled(last: number, window: number): boolean {
    return last !== 0 && this.#host.clock() - last < window;
  }

  /** CGCalendar::SetActionPending (0x5B7E20). */
  #setPending(pending: boolean): void {
    this.#actionPending = pending;
    this.#host.emit("CALENDAR_ACTION_PENDING", pending);
  }

  /** CGCalendar::CalendarError (0x5B9960): CALENDAR_UPDATE_ERROR in the client's words; nothing pending. */
  #error(key: string, argument?: string | number): void {
    const format = this.#host.text(key) ?? key;
    this.#host.emit("CALENDAR_UPDATE_ERROR", argument === undefined ? format : formatText(format, [argument]));
    this.#setPending(false);
  }
}

/** CGCalendar::GetCalendarTypeString (0x5B7FD0). */
function calendarType(flags: number): string {
  if (flags & 0x1) return "PLAYER";
  if (flags & 0x40) return "GUILD_ANNOUNCEMENT";
  if (flags & 0x400) return "GUILD_EVENT";
  if (flags & 0x4) return "SYSTEM";
  if (flags & 0x8) return "HOLIDAY";
  if (flags & 0x80) return "RAID_LOCKOUT";
  if (flags & 0x200) return "RAID_RESET";
  if (flags & 0x2 || flags & 0x100) return "PLAYER";
  return "";
}

/** QSortEvents (0x5BFD20) for the events this client lists: pending invites first, then player and guild events, then lockouts, by start and title. */
function compareDayEvents(left: DayEvent, right: DayEvent, title: (event: DayEvent) => string): number {
  const pending = Number((right.flags & 0x1) !== 0) - Number((left.flags & 0x1) !== 0);
  if (pending) return pending;
  const own = Number((right.type & 0x543) !== 0) - Number((left.type & 0x543) !== 0);
  if (own) return own;
  if (left.start !== right.start) return left.start - right.start;
  return title(left).toLowerCase().localeCompare(title(right).toLowerCase());
}

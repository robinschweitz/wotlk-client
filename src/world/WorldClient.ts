// The world session of one character after CMSG_PLAYER_LOGIN: reads the server's packets into the
// world state and tells the interface (once FrameXML runs) with the events the client fires.
//
// Packets handled so far: login verification, game time, the zone (initial world states), the
// server's time sync (which the client must answer) and the player's own fields from the update
// objects (health, power, level, experience, money).

import { LootRolls } from "./LootRolls.ts";
import { formatString } from "./UnitTooltip.ts";
import { combatText } from "./CombatText.ts";
import { Death } from "./Death.ts";
import { Trainer } from "./Trainer.ts";
import { Merchant } from "./Merchant.ts";
import { Trade } from "./Trade.ts";
import { Quests } from "./Quests.ts";
import { formatText, Loot } from "./Loot.ts";
import { GameObjects, type LockRecord } from "./GameObjects.ts";
import { itemQualityColor } from "../data/WorldTables.ts";
import { CHAT_MESSAGE_TYPES, OPCODES, UNIT_FIELDS as F } from "../generated/protocol.ts";
import { inflateUpdateObject, parseUpdateObject, readPackedGuid, UPDATE_TYPE, type UpdateBlock } from "../net/UpdateObject.ts";
import { opcodeName } from "../net/OpcodeNames.ts";
import { currentPosition, makePath, MOVEMENT_RELAYS, ownMovement, pathFacing, readMonsterMove, readTransportMove, SPLINE_ENABLED, splinePath, stopPath, UNGROUNDED_FLAGS } from "./ObjectMovement.ts";
import { Logout } from "./Logout.ts";
import { Calendar } from "./Calendar.ts";
import { CreatureNames, unitView } from "./Units.ts";
import { Melee, type CombatParticipant } from "./Melee.ts";
import { CombatLog } from "./CombatLog.ts";
import { makesUnitDied } from "./UnitDied.ts";
import { AURA_FLAG, Auras } from "./Auras.ts";
import { Threat } from "./Threat.ts";
import { SpellLog } from "./SpellLog.ts";
import { PacketReader } from "../net/PacketReader.ts";
import { PacketWriter } from "../net/PacketWriter.ts";
import type { CharacterSummary, WorldSession } from "../net/WorldSession.ts";
import { WorldState, playerFromCharacter, TYPE_ID, updateEncounter, type UnitState, type WorldObject } from "./WorldState.ts";
import { Chat } from "./Chat.ts";
import { Spells } from "./Spells.ts";
import { Items, isVisibleItemEntry } from "./Items.ts";
import { ItemCache } from "./ItemCache.ts";
import { Inventory } from "./Inventory.ts";
import { ItemCursor } from "./ItemCursor.ts";
import { equipErrorKey } from "./EquipErrors.ts";
import { Casting } from "./Casting.ts";
import { Channels } from "./Channels.ts";
import { Instances } from "./Instances.ts";
import { accountDataOf, ACCOUNT_DATA_TYPE } from "./AccountData.ts";
import { macroIdOf, Macros } from "./Macros.ts";
import { PetBar } from "./PetBar.ts";
import { canTarget, spellReach, type RangeTarget } from "./SpellRange.ts";
import { inventoryAlerts } from "./InventoryAlerts.ts";
import { ActionCountWatch, type ActionCountHost } from "./ActionCounts.ts";
import { Group, type MemberStats } from "./Group.ts";
import { showGameMessage } from "./GameMessages.ts";

/** AzerothCore's LoginFailureReason → the client's string for it (GlueStrings.lua CHAR_LOGIN_*). */
export const LOGIN_FAILURE_STRINGS = Object.freeze([
  "CHAR_LOGIN_FAILED", "CHAR_LOGIN_NO_WORLD", "CHAR_LOGIN_DUPLICATE_CHARACTER", "CHAR_LOGIN_NO_INSTANCES",
  "CHAR_LOGIN_DISABLED", "CHAR_LOGIN_NO_CHARACTER", "CHAR_LOGIN_LOCKED_FOR_TRANSFER", "CHAR_LOGIN_LOCKED_BY_BILLING",
  "CHAR_LOGIN_LOCKED_BY_MOBILE_AH",
]);

export class CharacterLoginError extends Error {
  readonly reason: number;

  constructor(reason: number) {
    super(`The worldserver refused the character login (reason ${reason})`);
    this.name = "CharacterLoginError";
    this.reason = reason;
  }
}

/** Update field ranges and the event the interface hears when one changes (stats, armor, damage, ratings). */
/** TYPEID_* (ObjectDefines.h). */
const OBJECT_TYPE = { item: 1, container: 2 } as const;

const STAT_EVENTS: readonly [number, number, string][] = [
  [F.UNIT_FIELD_STAT0, F.UNIT_FIELD_NEGSTAT0 + 5, "UNIT_STATS"],
  [F.UNIT_FIELD_RESISTANCES, F.UNIT_FIELD_RESISTANCEBUFFMODSNEGATIVE + 7, "UNIT_RESISTANCES"],
  [F.UNIT_FIELD_ATTACK_POWER, F.UNIT_FIELD_ATTACK_POWER_MULTIPLIER + 1, "UNIT_ATTACK_POWER"],
  [F.UNIT_FIELD_RANGED_ATTACK_POWER, F.UNIT_FIELD_RANGED_ATTACK_POWER + 3, "UNIT_RANGED_ATTACK_POWER"],
  [F.UNIT_FIELD_MINDAMAGE, F.UNIT_FIELD_MAXOFFHANDDAMAGE + 1, "UNIT_DAMAGE"],
  [F.UNIT_FIELD_MINRANGEDDAMAGE, F.UNIT_FIELD_MAXRANGEDDAMAGE + 1, "UNIT_RANGEDDAMAGE"],
  [F.PLAYER_FIELD_COMBAT_RATING_1, F.PLAYER_FIELD_COMBAT_RATING_1 + 25, "COMBAT_RATING_UPDATE"],
  [F.PLAYER_FIELD_MOD_DAMAGE_DONE_POS, F.PLAYER_FIELD_MOD_HEALING_DONE_POS + 1, "PLAYER_DAMAGE_DONE_MODS"],
  [F.PLAYER_QUEST_LOG_1_1, F.PLAYER_QUEST_LOG_1_1 + 25 * 5, "QUEST_LOG_UPDATE"],
];

/** The client's power type tokens by index (FrameXML's UNIT_MANA & co. events name them). */
const POWER_EVENTS = ["UNIT_MANA", "UNIT_RAGE", "UNIT_FOCUS", "UNIT_ENERGY", "UNIT_HAPPINESS", undefined, "UNIT_RUNIC_POWER"] as const;

/** AzerothCore's ByteBuffer::AppendPackedTime: minute, hour, weekday, day-1, month-1, year-2000. */
export function unpackTime(packed: number): { minute: number; hour: number; weekday: number; day: number; month: number; year: number } {
  return {
    minute: packed & 0x3f,
    hour: (packed >>> 6) & 0x1f,
    weekday: (packed >>> 11) & 0x7,
    day: ((packed >>> 14) & 0x3f) + 1,
    month: ((packed >>> 20) & 0xf) + 1,
    year: ((packed >>> 24) & 0x1f) + 2000,
  };
}

export interface WorldPosition { map: number; x: number; y: number; z: number; facing: number }

/** A GUID as the combat log and UnitGUID write it: 0x and sixteen upper-case hex digits. */
/**
 * CHAT_MSG_<type> by chat type number (a game message's chat line): the server's types, and the
 * client's own after them (its type -> event table at 0x9fbe80: 0x34 CHAT_MSG_TARGETICONS).
 */
const CHAT_EVENT_NAMES: ReadonlyMap<number, string> = new Map([
  ...Object.entries(CHAT_MESSAGE_TYPES).map(([name, code]): [number, string] => [code, name]),
  [0x34, "CHAT_MSG_TARGETICONS"],
]);

/** The packed GUID at a payload's offset, without reading on. */
function readPackedGuidAt(payload: Uint8Array, offset: number): bigint {
  return readPackedGuid(new PacketReader(payload.subarray(offset)));
}

function combatGuid(guid: bigint): string {
  return `0x${guid.toString(16).toUpperCase().padStart(16, "0")}`;
}

/** The player's spell events after which its current spell is another (see `emit`). */
const PLAYER_SPELL_STATES = new Set(["UNIT_SPELLCAST_START", "UNIT_SPELLCAST_STOP", "UNIT_SPELLCAST_FAILED", "UNIT_SPELLCAST_INTERRUPTED",
  "UNIT_SPELLCAST_SUCCEEDED", "UNIT_SPELLCAST_CHANNEL_START", "UNIT_SPELLCAST_CHANNEL_STOP"]);

/** One saved instance (SMSG_RAID_INSTANCE_INFO). */
export interface SavedInstance { map: number; difficulty: number; id: bigint; locked: boolean; extended: boolean; reset: number }

export class WorldClient {
  readonly session: WorldSession;
  readonly world: WorldState;
  /** Where the server put the character (SMSG_LOGIN_VERIFY_WORLD). */
  position: WorldPosition | undefined;
  /** Counts the server's placements (login, teleports, a new map): local movement starts again from each. */
  placements = 0;
  /** The server's calendar date at login (SMSG_LOGIN_SETTIMESPEED). */
  date: { weekday: number; day: number; month: number; year: number } | undefined;
  /** The world interface's event function, once it runs (attach). */
  #fire: ((event: string, ...args: (string | number | boolean | undefined)[]) => void) | undefined;
  /** Events from before the interface ran (the message of the day comes right after login). */
  readonly #backlog: [string, (string | number | boolean | undefined)[]][] = [];
  readonly chat: Chat;
  readonly spells: Spells;
  readonly channels: Channels;
  readonly items: Items;
  readonly itemCache: ItemCache;
  readonly inventory: Inventory;
  readonly cursor: ItemCursor;
  readonly casting: Casting;
  readonly logout: Logout;
  readonly calendar: Calendar;
  readonly creatures: CreatureNames;
  readonly combatLog = new CombatLog();
  readonly melee: Melee;
  readonly loot: Loot;
  /** Game objects the player uses (chests): their templates and a right click on one (GameObjects.ts). */
  readonly gameObjects: GameObjects;
  /** Lock.dbc (set once the world tables are there). */
  lockRecord: ((id: number) => LockRecord | undefined) | undefined;
  readonly lootRolls: LootRolls;
  readonly quests: Quests;
  readonly merchant: Merchant;
  readonly trade: Trade;
  readonly trainer: Trainer;
  readonly death: Death;
  readonly auras: Auras;
  /** Each unit's threat list (the threat functions and events). */
  readonly threat: Threat;
  /** The player's party or raid (Group.ts). */
  readonly group: Group;
  readonly instances: Instances;
  /** The controlled unit's bar (SMSG_PET_SPELLS): the vehicle and possess bar in slots 121-132. */
  readonly petBar: PetBar;
  /** The account's and the character's macros, from the account data (Macros.ts). */
  readonly macros: Macros;
  #loadAccountData: () => void = () => undefined;
  /** The pending summon (0xbd0870 summoner, 0xbd0868 area, 0xbd0864 the answer's deadline). */
  summon: { summoner: bigint; area: number; until: number } | undefined;
  /** The unit the player's movement keys move instead of the character (a driven vehicle), if any. */
  moving: bigint | undefined;
  /** Whether the player controls its character (SMSG_CLIENT_CONTROL_UPDATE; +0x1858 bit 0 cleared). */
  controlled = true;
  /** When an item's enchantment slots run out (performance.now() ms; the item's +0x3a4 table). */
  readonly enchantExpiry = new Map<bigint, number[]>();
  /** GetInventoryAlertStatus's table (0xc24238). */
  inventoryAlerts: number[] = new Array(12).fill(0);
  /** The player's combo points and the unit they are on (0xbd084d / 0xbd08a8). */
  combo = { target: 0n, points: 0 };
  /** What the action bar's counts read (ActionCounts.ts). */
  readonly actionCounts: ActionCountHost = {
    action: (slot) => this.spells.action(slot),
    spell: (id) => this.spells.records.get(id),
    template: (entry) => this.itemCache.get(entry),
    carried: (entry, charges) => this.inventory.carried(entry, charges),
    worn: (entry) => this.inventory.worn(entry),
  };
  readonly #actionCountWatch = new ActionCountWatch();
  /** The player's movement flags (MOVEMENTFLAG_*), from the page's mover. */
  playerMoveFlags: (() => number) | undefined;
  /** Map.dbc and MapDifficulty.dbc as the page loaded them (the difficulty's GlobalStrings key). */
  maps: { flags(map: number): number; instanceType(map: number): number | undefined; name(map: number): string | undefined; difficultyKey(map: number, difficulty: number): string | undefined; encounters(map: number, difficulty: number, mask: number): { total: number; killed: number }; vehicle(id: number): { flags: number; seats: number[]; uiIndicator: number } | undefined; vehicleSeat(id: number): { flags: number; attachment: number; offset: [number, number, number]; uiSkin: number; flagsB: number; abilityDisplay: number } | undefined; vehicleIndicator(id: number): { texture: string; seats: { seat: number; x: number; y: number }[] } | undefined } | undefined;
  readonly spellLog: SpellLog;
  /** How unit a stands to unit b by their faction templates (2 hostile, 4 neutral, 5 friendly); set once the tables are there. */
  reaction: ((ours: number, theirs: number) => number | undefined) | undefined;
  /** The raid and dungeon locks the server last listed (SMSG_RAID_INSTANCE_INFO). */
  savedInstances: SavedInstance[] = [];
  /** An instance's name with its difficulty (WorldTables). */
  instanceName: ((map: number, difficulty: number) => string | undefined) | undefined;
  /** A CVar's value (stopAutoAttackOnTargetChange). */
  cvar: ((name: string) => string | undefined) | undefined;
  /** A map change began (SMSG_TRANSFER_PENDING), and the character arrived (or it was called off). */
  transferring: ((map: number) => void) | undefined;
  /** The player is knocked back (SMSG_MOVE_KNOCK_BACK) or rooted (SMSG_FORCE_MOVE_[UN]ROOT): the mover answers. */
  knockedBack: ((cos: number, sin: number, xySpeed: number, zspeed: number, counter: number) => void) | undefined;
  rooted: ((on: boolean, counter: number) => void) | undefined;
  /** A movement state set or cleared (water walking, slow fall, hover, may fly): flag, on, counter, the _ACK opcode. */
  moveState: ((flag: number, on: boolean, counter: number, ack: number) => void) | undefined;
  /** The collision height the server sets (a mount's). */
  collisionHeight: ((height: number, counter: number) => void) | undefined;
  /** A unit plays an emote (SMSG_EMOTE): the emote's id (Emotes.dbc). */
  emoted: ((guid: bigint, emote: number) => void) | undefined;
  /** The server set one of the player's speeds (SMSG_FORCE_*_SPEED_CHANGE): the mover takes it and answers. */
  speedForced: ((kind: "walk" | "run" | "runBack" | "swim" | "swimBack" | "flight" | "flightBack" | "turn" | "pitch", speed: number, counter: number, ack: number) => void) | undefined;
  arrived: (() => void) | undefined;
  /** A unit swung in melee (the 3D world plays its attack). */
  swung: ((attacker: bigint) => void) | undefined;
  /** A unit, player or object left the client's view (the mouseover lets go of it). */
  forgotten: ((guid: bigint) => void) | undefined;
  /** The mouseover unit's name (and creature data) arrived: its tooltip is built again. */
  mouseoverNamed: (() => void) | undefined;
  readonly #unitViews = new WeakMap<WorldObject, UnitState>();
  /** The character's session ended (SMSG_LOGOUT_COMPLETE, ForceQuit): `quit` leaves the game. */
  onEnded: ((quit: boolean) => void) | undefined;
  /** A pending logout or quit was called off. */
  onLogoutCancelled: (() => void) | undefined;
  /** Each bag's contents at the last BAG_UPDATE (Inventory.signatures). */
  #bagSignatures: string[] = [];
  /** Client strings by name, once the world interface runs. */
  text: ((name: string) => string | undefined) | undefined;
  /** Language names for chat (Languages.dbc), set once the world tables are loaded. */
  languageName: ((id: number) => string | undefined) | undefined;
  readonly #stop: (() => void)[] = [];
  #closed = false;
  /** Update objects are applied in arrival order, though compressed ones inflate asynchronously. */
  /** Problems with a packet: logged, and the session goes on. */
  log: (message: string, error?: unknown) => void = () => {};

  constructor(connection: WorldSession, character: CharacterSummary) {
    this.session = connection;
    // Every part subscribes through this view: close() ends all of their subscriptions.
    const session = connection.scope(this.#stop);
    // A handler that throws loses the rest of its packet; say so instead of failing silently.
    connection.onHandlerError = (opcode, error) => this.log(`handling ${opcodeName(opcode)}`, error);
    this.world = new WorldState(playerFromCharacter(character));
    this.chat = new Chat({
      session, player: { guid: character.guid, name: character.name },
      languageName: (id) => this.languageName?.(id),
      emit: (event, ...args) => this.emit(event, ...args),
      channel: (name) => this.channels.byName(name),
      named: (guid) => { for (const token of this.#groupTokens(guid)) this.emit("UNIT_NAME_UPDATE", token); },
    });
    this.channels = new Channels({
      session, player: { guid: character.guid, name: character.name },
      emit: (event, ...args) => this.emit(event, ...args),
      nameOf: (guid) => this.chat.nameOf(guid),
    });
    this.spells = new Spells({
      session,
      emit: (event, ...args) => this.emit(event, ...args),
      text: (name) => this.text?.(name),
      castSent: (id) => this.casting.sent(id),
      target: () => this.world.target,
      attack: () => this.melee.toggle(),
      vehicleSpell: (slot) => this.petBar.spellAt(slot),
      canTarget: (spell, guid) => { const facts = this.#targetFacts(guid); return facts !== undefined && canTarget(spell, facts); },
      friendly: (guid) => this.#targetFacts(guid)?.friendly ?? false,
      reach: (spell, guid) => {
        const facts = this.#targetFacts(guid);
        const there = this.#placeOf(guid), here = this.#placeOf(this.world.player.guid);
        if (!facts || !there || !here) return undefined;
        const caster = { ...here, moving: ((this.playerMoveFlags?.() ?? 0) & 0x100d) !== 0 };
        return spellReach(spell, caster, { ...facts, ...there, moving: this.#moving(guid) });
      },
      playerGuid: () => this.world.player.guid,
      cvar: (name) => this.cvar?.(name),
    });
    this.casting = new Casting({
      session, player: { guid: character.guid },
      spell: (id) => this.spells.records.get(id),
      itemSpell: (itemId, spellId) => this.itemCache.get(itemId)?.spells.find((spell) => spell.id === spellId),
      load: (spellIds, itemIds) => Promise.all([this.spells.want(spellIds), ...itemIds.map((id) => this.itemCache.load(id))])
        .then(() => undefined, (error: unknown) => this.log("initial cooldowns", error)),
      emit: (event, ...args) => this.emit(event, ...args),
      now: () => performance.now(),
      target: () => this.world.target,
      pet: () => this.petBar.guid,
      want: (ids) => this.spells.want(ids),
      logCast: (event, caster, target, spellId) => this.spellLog.entry(event, caster, target ?? 0n, spellId, (base) => base),
    });
    this.logout = new Logout({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      ended: (quit) => this.onEnded?.(quit),
      cancelled: () => this.onLogoutCancelled?.(),
    });
    this.calendar = new Calendar({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      player: () => this.world.player.guid, level: () => this.world.player.level,
      now: () => this.world.dateTime(), clock: () => performance.now(),
      nameOf: (guid) => this.chat.nameOf(guid), whenNamed: (guid, then) => this.chat.whenNamed(guid, then),
      unmodelled: (what) => this.log("calendar", new Error(`${what} is not handled by wotlk-client`)),
      mapName: (map) => this.maps?.name(map), difficultyKey: (map, difficulty) => this.maps?.difficultyKey(map, difficulty),
    });
    this.creatures = new CreatureNames(session);
    this.creatures.onName = (entry) => {
      const target = this.world.target === undefined ? undefined : this.world.objects.get(this.world.target);
      if (target?.fields.get(3) === entry) this.emit("UNIT_NAME_UPDATE", "target");
      this.quests.namesArrived();
      const mouseover = this.world.mouseover === undefined ? undefined : this.world.objects.get(this.world.mouseover);
      if (mouseover?.fields.get(3) === entry) {
        this.emit("UNIT_NAME_UPDATE", "mouseover");
        this.mouseoverNamed?.();
      }
    };
    this.world.resolveUnit = (guid) => {
      const object = this.world.objects.get(guid);
      if (!object) return this.#memberView(guid);
      if (object.type !== TYPE_ID.unit && object.type !== TYPE_ID.player) return undefined;
      // A player's name: the name cache, asked for when not known yet (meanwhile a group member's name).
      let name: string;
      if (object.type === TYPE_ID.player) {
        const known = this.chat.nameOf(guid);
        if (known === undefined) this.chat.query(guid);
        name = known ?? this.group.member(guid)?.name ?? "";
      } else name = this.creatures.get(object.fields.get(3) ?? 0, guid)?.name ?? "";
      const view = unitView(object, name, this.#unitViews.get(object));
      this.#unitViews.set(object, view);
      return view;
    };
    this.melee = new Melee({
      session, player: character.guid,
      target: () => this.world.target,
      participant: (guid) => this.#participant(guid),
      token: (guid) => (guid === this.world.player.guid ? "player" : guid === this.world.target ? "target" : undefined),
      emit: (event, ...args) => this.emit(event, ...args.map((arg) => (typeof arg === "boolean" ? (arg ? 1 : undefined) : arg))),
      text: (name) => this.text?.(name),
      sheath: () => (this.world.player.fields.get(F.UNIT_FIELD_BYTES_2) ?? 0) & 0xff,
      log: (event, source, dest, params) => this.combatLog.add({
        timestamp: Date.now() / 1000, event, params,
        source: { guid: combatGuid(source.guid), name: source.name, flags: source.flags },
        dest: { guid: combatGuid(dest.guid), name: dest.name, flags: dest.flags },
      }),
    });
    this.threat = new Threat({
      session,
      held: (guid) => guid === this.world.player.guid || this.world.objects.has(guid),
      // Melee range as the client measures it for the percent to pull (0x4f5f40): max(reach + reach + 4/3, 5).
      inMelee: (a, b) => {
        const unit = (guid: bigint) => (guid === this.world.player.guid ? { fields: this.world.player.fields, at: this.position } : (() => { const object = this.world.objects.get(guid); return object && { fields: object.fields, at: object.position }; })());
        const [x, y] = [unit(a), unit(b)];
        if (!x?.at || !y?.at) return false;
        const reach = (fields: Map<number, number>) => new Float32Array(Uint32Array.of(fields.get(F.UNIT_FIELD_COMBATREACH) ?? 0).buffer)[0]!;
        const range = Math.max(reach(x.fields) + reach(y.fields) + 4 / 3, 5);
        return (x.at.x - y.at.x) ** 2 + (x.at.y - y.at.y) ** 2 + (x.at.z - y.at.z) ** 2 <= range * range;
      },
    });
    this.auras = new Auras({
      session, now: () => performance.now(),
      changed: (guid) => {
        if (guid === this.world.player.guid) this.emit("UNIT_AURA", "player");
        for (const token of this.#tokensOf(guid)) this.emit("UNIT_AURA", token);
      },
      // The native client reads Spell.dbc at once; here a record can still be on its way when the
      // interface draws the aura (no name, no icon), so the unit's auras are announced again once it came.
      want: (ids, guid) => {
        const late = ids.some((id) => !this.spells.records.has(id));
        void this.spells.want(ids).then(() => {
          if (!late) return;
          if (guid === this.world.player.guid) this.emit("UNIT_AURA", "player");
          for (const token of this.#tokensOf(guid)) this.emit("UNIT_AURA", token);
        }).catch((error: unknown) => this.log("aura spell records", error));
      },
      logged: (event, aura, unit, stacks) => {
        const auraType = aura.flags & AURA_FLAG.positive ? "BUFF" : "DEBUFF";
        this.spellLog.entry(event, aura.caster, unit, aura.spellId, (base) => (stacks === undefined ? [...base, auraType] : [...base, auraType, stacks]));
      },
    });
    this.group = new Group({
      send: (opcode, payload) => session.send(opcode, payload),
      player: () => ({ guid: this.world.player.guid, name: this.world.player.name }),
      emit: (event, ...args) => this.emit(event, ...args),
      message: (index, ...args) => { this.gameMessage(index, ...args); },
      text: (name) => this.text?.(name),
      chat: (type, text) => {
        const event = CHAT_EVENT_NAMES.get(type);
        if (event) this.emit(event, text, "", "", "", "", "", 0, 0, "", 0, 0, "");
      },
    });
    this.world.group = this.group;
    // Macros: account data 4 (the account's) and 5 (the character's), saved back on each change.
    const accountData = accountDataOf(connection);
    accountData.character = character.guid;
    accountData.log = (message, error) => this.log(message, error);
    this.macros = new Macros({
      save: (list, text) => accountData.save(list === 0 ? ACCOUNT_DATA_TYPE.globalMacros : ACCOUNT_DATA_TYPE.characterMacros, text),
      emit: (event, ...args) => this.emit(event, ...args),
      // 0x5aa920: each of the 144 slots holding the macro, ACTIONBAR_SLOT_CHANGED(slot).
      changed: (id) => {
        for (let slot = 1; slot <= 144; slot++) if (macroIdOf(this.spells.action(slot)) === id) this.emit("ACTIONBAR_SLOT_CHANGED", slot);
      },
    });
    this.#loadAccountData = () => {
      accountData.load(ACCOUNT_DATA_TYPE.globalMacros, (text) => this.macros.load(0, text));
      accountData.load(ACCOUNT_DATA_TYPE.characterMacros, (text) => this.macros.load(1, text));
    };
    this.petBar = new PetBar({
      on: (opcode, handler) => { session.on(opcode, (packet) => handler(new PacketReader(packet.payload))); },
      charm: () => BigInt(this.world.player.fields.get(F.UNIT_FIELD_CHARM) ?? 0) | (BigInt(this.world.player.fields.get(F.UNIT_FIELD_CHARM + 1) ?? 0) << 32n),
      abilityDisplay: () => (this.vehicle ? this.vehicleSeat()?.seat.abilityDisplay : undefined),
      emit: (event, ...args) => this.emit(event, ...args),
      want: (ids) => this.spells.want(ids),
    });
    this.instances = new Instances({
      group: this.group, send: (opcode, payload) => session.send(opcode, payload),
      on: (opcode, handler) => { session.on(opcode, (packet) => handler(new PacketReader(packet.payload))); },
      playerGuid: () => this.world.player.guid, map: () => this.world.player.map,
      mapFlags: (map) => this.maps?.flags(map) ?? 0, instanceType: (map) => this.maps?.instanceType(map),
      mapName: (map) => this.maps?.name(map), mapDifficultyName: (map, difficulty) => {
        const key = this.maps?.difficultyKey(map, difficulty);
        return key ? this.text?.(key) : undefined;
      },
      text: (key) => this.text?.(key),
      message: (index, ...args) => { this.gameMessage(index, ...args); },
      system: (text) => this.emit("CHAT_MSG_SYSTEM", text, "", "", "", "", "", 0, 0, "", 0, 0, ""),
      emit: (event) => this.emit(event),
      encounters: (map, difficulty, mask) => this.maps?.encounters(map, difficulty, mask) ?? { total: 0, killed: 0 },
      now: () => performance.now(),
    });
    this.spellLog = new SpellLog({
      session, participant: (guid) => this.#participant(guid),
      spell: (id) => {
        const record = this.spells.records.get(id);
        return record && { name: record.name, school: record.school };
      },
      want: (ids) => this.spells.want(ids),
      log: (timestamp, event, source, dest, params) => this.combatLog.add({
        timestamp, event, params,
        source: { guid: combatGuid(source.guid), name: source.name, flags: source.flags },
        dest: { guid: combatGuid(dest.guid), name: dest.name, flags: dest.flags },
      }),
    });
    this.inventory = new Inventory(this.world);
    this.cursor = new ItemCursor({ session, inventory: this.inventory, emit: (event, ...args) => this.emit(event, ...args), bonding: (entry) => this.itemCache.get(entry)?.bonding, lockedElsewhere: (location) => this.trade.holds(location) });
    this.items = new Items({ world: this.world, inventory: this.inventory, emit: (event, ...args) => this.emit(event, ...args) });
    this.itemCache = new ItemCache({
      session, emit: (event, ...args) => this.emit(event, ...args),
      // An item's spells, and the spells their texts refer to, for its tooltip.
      described: (template) => {
        this.quests.namesArrived();
        void this.spells.want(template.spells.map((spell) => spell.id)).catch((error: unknown) => this.log("item spell records", error));
      },
    });
    this.loot = new Loot({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      item: (entry) => {
        const template = this.itemCache.get(entry);
        if (!template) return undefined;
        const icon = this.items.records.get(entry)?.icon ?? "";
        const link = `${itemQualityColor(template.quality).hex}|Hitem:${entry}:0:0:0:0:0:0:0:${this.world.player.level}|h[${template.name}]|h|r`;
        return { name: template.name, quality: template.quality, icon, link };
      },
      load: async (entries) => {
        await Promise.all([this.items.want(entries), ...entries.map((entry) => this.itemCache.load(entry))]);
      },
      chat: (type, text) => this.chat.local(type, text),
      player: () => this.world.player.guid,
      playerInSight: (guid) => (this.world.objects.get(guid)?.type === TYPE_ID.player ? this.chat.nameOf(guid) : undefined),
      log: (message, error) => this.log(message, error),
    });
    this.gameObjects = new GameObjects({
      session,
      object: (guid) => this.world.objects.get(guid),
      // The player is not in world.objects (#apply keeps it apart): its own record (Forge live run
      // d3b1f02fedb8: looked up there, CanUse saw no player and refused every object).
      player: () => this.world.player,
      playerDead: () => this.world.player.fields.get(F.UNIT_FIELD_HEALTH) === 0,
      lock: (id) => this.lockRecord?.(id),
      knownSpells: () => [...this.spells.known].flatMap((id) => {
        const record = this.spells.records.get(id);
        return record ? [{ id, effects: record.text.effects }] : [];
      }),
      // ObjectReaction(player): the object's reaction towards the player.
      reaction: (faction) => this.reaction?.(this.world.player.fields.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0, faction),
      closeLoot: () => this.loot.close(),
      castAt: (spell, guid) => this.spells.castAtObject(spell, guid),
      error: (name, ...args) => {
        const format = this.text?.(name);
        if (format) this.emit("UI_ERROR_MESSAGE", formatText(format, args));
      },
      spellName: (id) => this.spells.records.get(id)?.name,
    });
    // Group loot rolls (LootRolls.ts); the item's random property goes into its link's suffix field.
    this.lootRolls = new LootRolls({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      item: (entry, _suffix, property) => {
        const template = this.itemCache.get(entry);
        const record = this.items.records.get(entry);
        if (!template) return undefined;
        const link = `${itemQualityColor(template.quality).hex}|Hitem:${entry}:0:0:0:0:0:${property}:0:${this.world.player.level}|h[${template.name}]|h|r`;
        return { name: template.name, quality: template.quality, icon: record?.icon ?? "", link, bonding: template.bonding, flags2: template.flags2,
          allowableClass: template.allowableClass, allowableRace: template.allowableRace, requiredDisenchantSkill: template.requiredDisenchantSkill };
      },
      load: async (entries) => { await Promise.all([this.items.want(entries), ...entries.map((entry) => this.itemCache.load(entry))]); },
      chat: (text) => this.chat.local("LOOT", text),
      system: (text) => this.emit("CHAT_MSG_SYSTEM", text, "", "", "", "", "", 0, 0, "", 0, 0, ""),
      player: () => {
        const bytes0 = this.world.player.fields.get(F.UNIT_FIELD_BYTES_0) ?? 0;
        return { guid: this.world.player.guid, map: this.world.player.map, race: bytes0 & 0xff, classId: (bytes0 >>> 8) & 0xff };
      },
      nameOf: (guid) => this.chat.nameOf(guid) ?? (guid === this.world.player.guid ? this.world.player.name : undefined),
      cvar: (name) => this.cvar?.(name),
      now: () => performance.now(),
    });
    this.quests = new Quests({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      playerFields: () => this.world.player.fields,
      npcGender: (guid) => ((this.world.objects.get(guid)?.fields.get(F.UNIT_FIELD_BYTES_0) ?? 0) >>> 16) & 0xff,
      setNpc: (guid) => { this.world.npc = guid; if (guid !== undefined) this.world.resolveUnit?.(guid); },
      creatureName: (entry) => this.creatures.get(entry, 0n)?.name,
      itemName: (entry) => this.itemCache.get(entry)?.name,
      itemCount: (entry) => this.inventory.count(entry),
      log: (message, error) => this.log(message, error),
    });
    this.merchant = new Merchant({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      playerFields: () => this.world.player.fields,
      npcFlags: (guid) => this.world.objects.get(guid)?.fields.get(F.UNIT_NPC_FLAGS) ?? 0,
      setNpc: (guid) => { this.world.npc = guid; },
      load: async (items) => {
        await Promise.all([this.items.want(items), ...items.map((item) => this.itemCache.load(item))]);
      },
      log: (message, error) => this.log(message, error),
    });
    this.trade = new Trade({
      session, emit: (event, ...args) => this.emit(event, ...args), text: (name) => this.text?.(name),
      message: (index, ...args) => { this.gameMessage(index, ...args); },
      setNpc: (guid) => { this.world.npc = guid; if (guid !== undefined) this.world.resolveUnit?.(guid); },
      whenNamed: (guid, then) => this.chat.whenNamed(guid, then),
      playerInSight: (guid) => this.world.objects.get(guid)?.type === TYPE_ID.player,
      dead: () => (this.world.player.fields.get(F.UNIT_FIELD_HEALTH) ?? 1) === 0,
      money: () => this.world.player.fields.get(F.PLAYER_FIELD_COINAGE) ?? 0,
      cvar: (name) => this.cvar?.(name),
      lockChanged: (location) => {
        if ("inventory" in location) this.emit("ITEM_LOCK_CHANGED", location.inventory);
        else this.emit("ITEM_LOCK_CHANGED", location.bag, location.slot);
      },
      now: () => performance.now(),
    });
    this.trainer = new Trainer({
      session, emit: (event, ...args) => this.emit(event, ...args),
      setNpc: (guid) => { this.world.npc = guid; },
      load: (spells) => this.spells.want(spells),
      spell: (id) => this.spells.records.get(id),
      log: (message, error) => this.log(message, error),
    });
    // The floating combat text: what the combat log says happened to the player.
    this.combatLog.onEntry = (entry) => {
      const text = combatText(entry, (guid) => guid === combatGuid(this.world.player.guid));
      if (text) this.emit("COMBAT_TEXT_UPDATE", ...text);
      this.#damageNumber(entry);
      if (entry.event === "SWING_DAMAGE" || entry.event === "SWING_MISSED") {
        try { this.swung?.(BigInt(entry.source.guid)); } catch { /* not a GUID */ }
      }
    };
    this.death = new Death({
      session, emit: (event, ...args) => this.emit(event, ...args),
      playerGuid: () => this.world.player.guid, playerFields: () => this.world.player.fields, playerHealth: () => this.world.player.health,
      objects: () => this.world.objects.values(), position: () => this.position, now: () => performance.now(),
    });
    // Items on the action bars need their icons too (after Spells has read the buttons).
    this.#stop.push(session.on(OPCODES.SMSG_ACTION_BUTTONS, () => {
      void this.items.want(this.spells.itemActions()).catch((error: unknown) => this.log("item records", error));
      for (const entry of this.spells.itemActions()) this.itemCache.get(entry);
    }));
    const on = (opcode: number, handler: (reader: PacketReader) => void) =>
      this.#stop.push(session.on(opcode, (packet) => handler(new PacketReader(packet.payload))));

    // The group (Group.ts): its list, invitations, leader, leaving, and members' stats out of sight.
    const raw = (opcode: number, handler: (payload: Uint8Array) => void) => this.#stop.push(session.on(opcode, (packet) => handler(packet.payload)));
    // A member new to the group whose unit is not in sight is asked for (CMSG_REQUEST_PARTY_MEMBER_STATS,
    // u64 GUID): the party slots' setter 0x52d410, the raid roster's RaidInfo.cpp loop 0x57551d..0x575584.
    raw(OPCODES.SMSG_GROUP_LIST, (payload) => {
      const before = new Set(this.group.members.map((member) => member.guid));
      this.group.list(payload);
      for (const member of this.group.members) {
        if (before.has(member.guid) || member.guid === this.world.player.guid || this.world.objects.has(member.guid)) continue;
        this.session.send(OPCODES.CMSG_REQUEST_PARTY_MEMBER_STATS, new PacketWriter().u64(member.guid).toUint8Array());
      }
    });
    raw(OPCODES.SMSG_GROUP_INVITE, (payload) => this.group.invited(payload));
    raw(OPCODES.SMSG_GROUP_CANCEL, () => this.group.inviteCancelled());
    raw(OPCODES.SMSG_GROUP_DECLINE, (payload) => this.group.declined(payload));
    raw(OPCODES.SMSG_GROUP_SET_LEADER, (payload) => this.group.leaderNamed(payload));
    raw(OPCODES.SMSG_GROUP_DESTROYED, () => this.group.destroyed());
    raw(OPCODES.SMSG_GROUP_UNINVITE, () => this.group.uninvited());
    raw(OPCODES.SMSG_PARTY_COMMAND_RESULT, (payload) => this.group.commandResult(payload));
    // Raid target icons and the ready check (Group.ts; their handlers are registered at 0x5756c0).
    raw(OPCODES.MSG_RAID_TARGET_UPDATE, (payload) => this.group.raidTargetUpdate(payload, (guid) => {
      if (guid === this.world.player.guid) return this.world.player.name;
      return this.world.objects.has(guid) ? this.world.resolveUnit?.(guid)?.name ?? "" : undefined;
    }));
    raw(OPCODES.MSG_RAID_READY_CHECK, (payload) => this.group.readyCheckStarted(payload, performance.now()));
    raw(OPCODES.MSG_RAID_READY_CHECK_CONFIRM, (payload) => this.group.readyCheckAnswered(payload, (guid) => (guid === this.world.player.guid ? ["player"] : this.#groupTokens(guid))));
    raw(OPCODES.MSG_RAID_READY_CHECK_FINISHED, () => this.group.readyCheckFinished());

    // The player's speeds (0x732450 -> 0x7307a0): packed GUID, u32 counter, for the run speed a u8,
    // then f32; only for the player's own character here, which answers with the _ACK.
    const SPEEDS = [
      [OPCODES.SMSG_FORCE_WALK_SPEED_CHANGE, OPCODES.CMSG_FORCE_WALK_SPEED_CHANGE_ACK, "walk"],
      [OPCODES.SMSG_FORCE_RUN_SPEED_CHANGE, OPCODES.CMSG_FORCE_RUN_SPEED_CHANGE_ACK, "run"],
      [OPCODES.SMSG_FORCE_RUN_BACK_SPEED_CHANGE, OPCODES.CMSG_FORCE_RUN_BACK_SPEED_CHANGE_ACK, "runBack"],
      [OPCODES.SMSG_FORCE_SWIM_SPEED_CHANGE, OPCODES.CMSG_FORCE_SWIM_SPEED_CHANGE_ACK, "swim"],
      [OPCODES.SMSG_FORCE_SWIM_BACK_SPEED_CHANGE, OPCODES.CMSG_FORCE_SWIM_BACK_SPEED_CHANGE_ACK, "swimBack"],
      [OPCODES.SMSG_FORCE_FLIGHT_SPEED_CHANGE, OPCODES.CMSG_FORCE_FLIGHT_SPEED_CHANGE_ACK, "flight"],
      [OPCODES.SMSG_FORCE_FLIGHT_BACK_SPEED_CHANGE, OPCODES.CMSG_FORCE_FLIGHT_BACK_SPEED_CHANGE_ACK, "flightBack"],
      [OPCODES.SMSG_FORCE_TURN_RATE_CHANGE, OPCODES.CMSG_FORCE_TURN_RATE_CHANGE_ACK, "turn"],
      [OPCODES.SMSG_FORCE_PITCH_RATE_CHANGE, OPCODES.CMSG_FORCE_PITCH_RATE_CHANGE_ACK, "pitch"],
    ] as const;
    for (const [opcode, ack, kind] of SPEEDS) {
      on(opcode, (reader) => {
        const guid = readPackedGuid(reader);
        const counter = reader.u32();
        if (opcode === OPCODES.SMSG_FORCE_RUN_SPEED_CHANGE) reader.u8();
        const speed = reader.f32();
        if (guid === this.world.player.guid) this.speedForced?.(kind, speed, counter, ack);
      });
    }

    // SMSG_MOVE_KNOCK_BACK (0x732450 -> 0x72d1b0): packed GUID, u32 counter, f32 cos, sin, horizontal
    // and vertical speed; SMSG_FORCE_MOVE_[UN]ROOT: packed GUID, u32 counter. For the player's own character.
    on(OPCODES.SMSG_MOVE_KNOCK_BACK, (reader) => {
      const guid = readPackedGuid(reader);
      const counter = reader.u32();
      const [cos, sin, xySpeed, zspeed] = [reader.f32(), reader.f32(), reader.f32(), reader.f32()];
      if (guid === this.world.player.guid) this.knockedBack?.(cos, sin, xySpeed, zspeed, counter);
    });
    for (const [opcode, on_] of [[OPCODES.SMSG_FORCE_MOVE_ROOT, true], [OPCODES.SMSG_FORCE_MOVE_UNROOT, false]] as const) {
      on(opcode, (reader) => {
        const guid = readPackedGuid(reader);
        const counter = reader.u32();
        if (guid === this.world.player.guid) this.rooted?.(on_, counter);
      });
    }
    // The movement states (0x7307a0): packed GUID, u32 counter; water walking 0x10000000, slow fall
    // 0x20000000, hover 0x40000000, may fly 0x1000000 (AzerothCore MovementFlags), each with its _ACK.
    const STATES: readonly [number, number, boolean, number][] = [
      [OPCODES.SMSG_MOVE_WATER_WALK, 0x10000000, true, OPCODES.CMSG_MOVE_WATER_WALK_ACK], [OPCODES.SMSG_MOVE_LAND_WALK, 0x10000000, false, OPCODES.CMSG_MOVE_WATER_WALK_ACK],
      [OPCODES.SMSG_MOVE_FEATHER_FALL, 0x20000000, true, OPCODES.CMSG_MOVE_FEATHER_FALL_ACK], [OPCODES.SMSG_MOVE_NORMAL_FALL, 0x20000000, false, OPCODES.CMSG_MOVE_FEATHER_FALL_ACK],
      [OPCODES.SMSG_MOVE_SET_HOVER, 0x40000000, true, OPCODES.CMSG_MOVE_HOVER_ACK], [OPCODES.SMSG_MOVE_UNSET_HOVER, 0x40000000, false, OPCODES.CMSG_MOVE_HOVER_ACK],
      [OPCODES.SMSG_MOVE_SET_CAN_FLY, 0x1000000, true, OPCODES.CMSG_MOVE_SET_CAN_FLY_ACK], [OPCODES.SMSG_MOVE_UNSET_CAN_FLY, 0x1000000, false, OPCODES.CMSG_MOVE_SET_CAN_FLY_ACK],
    ];
    for (const [opcode, flag, set, ack] of STATES) {
      on(opcode, (reader) => {
        const guid = readPackedGuid(reader);
        const counter = reader.u32();
        if (guid === this.world.player.guid) this.moveState?.(flag, set, counter, ack);
      });
    }
    // SMSG_MOVE_SET_COLLISION_HGT: packed GUID, u32 counter, f32 height.
    on(OPCODES.SMSG_MOVE_SET_COLLISION_HGT, (reader) => {
      const guid = readPackedGuid(reader);
      const counter = reader.u32();
      const height = reader.f32();
      if (guid === this.world.player.guid) this.collisionHeight?.(height, counter);
    });
    // SMSG_SPLINE_MOVE_* (0x741c30 -> 0x740ba0): packed GUID; a creature's movement state as the
    // server set it with the flag (AzerothCore MovementFlags): root 0x800, gravity off 0x400, walking
    // 0x100, swimming 0x200000, flying 0x2000000, water walking 0x10000000, slow fall 0x20000000,
    // hover 0x40000000. Its height follows (UNGROUNDED_FLAGS).
    const SPLINE_FLAGS: readonly [number, number, boolean][] = [
      [OPCODES.SMSG_SPLINE_MOVE_ROOT, 0x800, true], [OPCODES.SMSG_SPLINE_MOVE_UNROOT, 0x800, false],
      [OPCODES.SMSG_SPLINE_MOVE_GRAVITY_DISABLE, 0x400, true], [OPCODES.SMSG_SPLINE_MOVE_GRAVITY_ENABLE, 0x400, false],
      [OPCODES.SMSG_SPLINE_MOVE_SET_WALK_MODE, 0x100, true], [OPCODES.SMSG_SPLINE_MOVE_SET_RUN_MODE, 0x100, false],
      [OPCODES.SMSG_SPLINE_MOVE_START_SWIM, 0x200000, true], [OPCODES.SMSG_SPLINE_MOVE_STOP_SWIM, 0x200000, false],
      [OPCODES.SMSG_SPLINE_MOVE_SET_FLYING, 0x2000000, true], [OPCODES.SMSG_SPLINE_MOVE_UNSET_FLYING, 0x2000000, false],
      [OPCODES.SMSG_SPLINE_MOVE_WATER_WALK, 0x10000000, true], [OPCODES.SMSG_SPLINE_MOVE_LAND_WALK, 0x10000000, false],
      [OPCODES.SMSG_SPLINE_MOVE_FEATHER_FALL, 0x20000000, true], [OPCODES.SMSG_SPLINE_MOVE_NORMAL_FALL, 0x20000000, false],
      [OPCODES.SMSG_SPLINE_MOVE_SET_HOVER, 0x40000000, true], [OPCODES.SMSG_SPLINE_MOVE_UNSET_HOVER, 0x40000000, false],
    ];
    for (const [opcode, flag, set] of SPLINE_FLAGS) {
      on(opcode, (reader) => {
        const object = this.world.objects.get(readPackedGuid(reader));
        if (!object) return;
        const flags = set ? (object.moveFlags ?? 0) | flag : (object.moveFlags ?? 0) & ~flag;
        object.moveFlags = flags >>> 0;
        object.ungrounded = (flags & UNGROUNDED_FLAGS) !== 0;
      });
    }

    // SMSG_RAID_INSTANCE_INFO (Wow.exe 0x501030): u32 count, then per saved instance u32 map, u32
    // difficulty, u64 instance id, u8 locked, u8 extended, u32 seconds to its reset; then
    // UPDATE_INSTANCE_INFO.
    on(OPCODES.SMSG_RAID_INSTANCE_INFO, (reader) => {
      const count = reader.u32();
      const saved: SavedInstance[] = [];
      for (let i = 0; i < count; i++) {
        saved.push({ map: reader.u32(), difficulty: reader.u32(), id: reader.u64(), locked: reader.u8() !== 0, extended: reader.u8() !== 0, reset: reader.u32() });
      }
      this.savedInstances = saved;
      this.emit("UPDATE_INSTANCE_INFO");
    });
    // SMSG_RAID_INSTANCE_MESSAGE (0x50ca80): u32 type, u32 map, u32 difficulty, u32 seconds; the
    // instance's name with its difficulty (0x4fe070: DUNGEON_NAME_WITH_DIFFICULTY). Type 1
    // RAID_INSTANCE_WARNING_HOURS (hours), 2 RAID_INSTANCE_WARNING_MIN, 3 RAID_INSTANCE_WARNING_MIN_SOON
    // (minutes), 5 RAID_INSTANCE_EXPIRED as system lines; 4 the welcome (u8 locked, u8 extended):
    // RAID_INSTANCE_WELCOME(name, seconds, locked, extended).
    on(OPCODES.SMSG_RAID_INSTANCE_MESSAGE, (reader) => {
      const type = reader.u32(), map = reader.u32(), difficulty = reader.u32(), seconds = reader.u32();
      const name = this.instanceName?.(map, difficulty) ?? "";
      if (type === 4) {
        const locked = reader.remaining >= 1 ? reader.u8() !== 0 : false;
        const extended = reader.remaining >= 1 ? reader.u8() !== 0 : false;
        this.emit("RAID_INSTANCE_WELCOME", name, seconds, locked ? 1 : 0, extended ? 1 : 0);
        return;
      }
      const line = type === 1 ? ["RAID_INSTANCE_WARNING_HOURS", Math.trunc(seconds / 3600)] : type === 2 ? ["RAID_INSTANCE_WARNING_MIN", Math.trunc(seconds / 60)]
        : type === 3 ? ["RAID_INSTANCE_WARNING_MIN_SOON", Math.trunc(seconds / 60)] : type === 5 ? ["RAID_INSTANCE_EXPIRED", 0] : undefined;
      const format = line && this.text?.(line[0] as string);
      if (format) this.emit("CHAT_MSG_SYSTEM", formatString(format, name, line![1]!), "", "", "", "", "", 0, 0, "", 0, 0, "");
    });

    // SMSG_NOTIFICATION (0x401280): a text, shown as a system line (a leading "DEBUGACTION: " is left
    // out). Not built: the "~" forms (">", "#", "^n") that choose where else it goes.
    on(OPCODES.SMSG_NOTIFICATION, (reader) => {
      let text = reader.cString();
      if (text.startsWith("DEBUGACTION: ")) text = text.slice(13);
      if (!text.startsWith("~")) this.emit("CHAT_MSG_SYSTEM", text, "", "", "", "", "", 0, 0, "", 0, 0, "");
    });

    // SMSG_EMOTE (0x6cfe70): u32 emote, u64 unit (its animation, 0x73ab90).
    on(OPCODES.SMSG_EMOTE, (reader) => {
      const emote = reader.u32();
      const guid = reader.u64();
      this.emoted?.(guid, emote);
    });

    // SMSG_POWER_UPDATE (0x7236c0, 0x722c50): packed GUID, u8 power type, u32 value, held under the
    // maximum; UNIT_<POWER> only when it reaches the maximum (the bars read the power as they update).
    on(OPCODES.SMSG_POWER_UPDATE, (reader) => {
      const guid = readPackedGuid(reader);
      const type = reader.u8();
      const value = reader.u32();
      if (type > 6) return;
      const isPlayer = guid === this.world.player.guid;
      const fields = isPlayer ? this.world.player.fields : this.world.objects.get(guid)?.fields;
      if (!fields) return;
      const max = fields.get(F.UNIT_FIELD_MAXPOWER1 + type) ?? value;
      const shown = Math.min(value, max);
      if (fields.get(F.UNIT_FIELD_POWER1 + type) === shown) return;
      fields.set(F.UNIT_FIELD_POWER1 + type, shown);
      if (isPlayer) this.world.player.power.set(type, shown);
      const event = POWER_EVENTS[type];
      if (event && shown === max) for (const token of isPlayer ? ["player"] : this.#tokensOf(guid)) this.emit(event, token);
    });

    // SMSG_UPDATE_INSTANCE_ENCOUNTER_UNIT (0x5eddd0): u32 type; 0 engage (packed GUID, u8 priority),
    // 1 disengage (packed GUID), 2 a new priority (packed GUID, u8); each INSTANCE_ENCOUNTER_ENGAGE_UNIT.
    // Not built: 3-6, the encounter's objectives and timers; 7 sorts the list again.
    on(OPCODES.SMSG_UPDATE_INSTANCE_ENCOUNTER_UNIT, (reader) => {
      const type = reader.u32();
      const guid = type <= 2 ? readPackedGuid(reader) : 0n;
      // Engage, disengage and a new priority each carry a u8 (AzerothCore SendEncounterUnit; 0x5eddd0 reads it for all three).
      const priority = type <= 2 ? reader.u8() : 0;
      if (updateEncounter(this.world.encounter, type, guid, priority)) this.emit("INSTANCE_ENCOUNTER_ENGAGE_UNIT");
    });
    raw(OPCODES.SMSG_RAID_READY_CHECK_ERROR, () => this.group.readyCheckThrottled());
    for (const [opcode, full] of [[OPCODES.SMSG_PARTY_MEMBER_STATS, false], [OPCODES.SMSG_PARTY_MEMBER_STATS_FULL, true]] as const) {
      raw(opcode, (payload) => {
        const before = this.group.stats.get(readPackedGuidAt(payload, full ? 1 : 0));
        const guid = this.group.memberStats(payload, full);
        this.#memberStatsChanged(guid, before);
      });
    }

    on(OPCODES.SMSG_LOGIN_SETTIMESPEED, (reader) => {
      const time = unpackTime(reader.u32());
      const speed = reader.f32();
      this.date = { weekday: time.weekday, day: time.day, month: time.month, year: time.year };
      this.world.date = this.date;
      this.world.setGameTime(time.hour * 60 + time.minute, speed);
    });
    on(OPCODES.SMSG_INIT_WORLD_STATES, (reader) => {
      this.world.player.map = reader.u32();
      const zone = reader.u32();
      const changed = zone !== this.world.player.zone;
      this.world.player.zone = zone;
      if (changed) this.emit("ZONE_CHANGED_NEW_AREA");
    });
    // Objects are made and changed before any later packet is read (WorldSession.inOrder): a move, an
    // aura or a health change for a unit the same breath created must find it, as in the native
    // client, which inflates and applies the update in its handler.
    this.#stop.push(this.session.inOrder(OPCODES.SMSG_UPDATE_OBJECT, async (packet) => this.#applyUpdate(packet.payload)));
    this.#stop.push(this.session.inOrder(OPCODES.SMSG_COMPRESSED_UPDATE_OBJECT, async (packet) => this.#applyUpdate(await inflateUpdateObject(packet.payload))));
    on(OPCODES.SMSG_BINDPOINTUPDATE, (reader) => {
      reader.f32(); reader.f32(); reader.f32();
      this.world.home = { map: reader.u32(), area: reader.u32() };
    });
    // A refused item move: the client's red error line for the result (EquipErrors.ts); a level
    // requirement fills the line's %d.
    on(OPCODES.SMSG_INVENTORY_CHANGE_FAILURE, (reader) => {
      const result = reader.u8();
      if (result === 0) return;
      reader.u64(); reader.u64(); reader.u8();
      const level = result === 1 || result === 87 ? reader.u32() : undefined;
      const key = equipErrorKey(result);
      const pattern = key ? this.text?.(key) : undefined;
      if (pattern) this.emit("UI_ERROR_MESSAGE", level === undefined ? pattern : pattern.replace(/%(?:\d\$)?d/, String(level)));
    });
    // Teleports. Near (the same map): MSG_MOVE_TELEPORT_ACK carries the movement counter and the new
    // position; the client answers with the counter (AzerothCore Player::SendTeleportAckPacket,
    // HandleMoveTeleportAck: packed GUID, counter, time). Far: SMSG_NEW_WORLD names the map and position;
    // the client answers MSG_MOVE_WORLDPORT_ACK once it has loaded, and the server sends the world anew.
    on(OPCODES.MSG_MOVE_TELEPORT_ACK, (reader) => {
      const guid = readPackedGuid(reader);
      const counter = reader.u32();
      reader.u32(); reader.u16(); reader.u32(); // movement flags, flags2, time
      const [x, y, z, facing] = [reader.f32(), reader.f32(), reader.f32(), reader.f32()];
      if (this.position) this.position = { ...this.position, x, y, z, facing };
      this.placements++;
      session.send(OPCODES.MSG_MOVE_TELEPORT_ACK, new PacketWriter().packedGuid(guid).u32(counter).u32(Math.floor(performance.now()) >>> 0).toUint8Array());
    });
    // A map change is announced first (SMSG_TRANSFER_PENDING: the map u32, then a transport's entry
    // and map when on one): the loading screen rises; SMSG_TRANSFER_ABORTED takes it down.
    on(OPCODES.SMSG_TRANSFER_PENDING, (reader) => this.transferring?.(reader.u32()));
    on(OPCODES.SMSG_TRANSFER_ABORTED, () => this.arrived?.());
    on(OPCODES.SMSG_NEW_WORLD, (reader) => {
      const map = reader.u32();
      this.position = { map, x: reader.f32(), y: reader.f32(), z: reader.f32(), facing: reader.f32() };
      this.placements++;
      this.world.player.map = map;
      // The native client drops every object here (0x403d10 defers 0x403b70, which deletes the object
      // manager at 0x4d6750); the server sends the new map's objects, the player's own among them.
      // The player's items stay: they are the same and come again.
      for (const guid of [...this.world.objects.keys()]) if (guid !== this.world.player.guid) this.#forget(guid, false);
      this.emit("PLAYER_LEAVING_WORLD");
      session.send(OPCODES.MSG_MOVE_WORLDPORT_ACK, new Uint8Array(0));
      this.emit("PLAYER_ENTERING_WORLD");
      this.arrived?.();
    });
    on(OPCODES.SMSG_DESTROY_OBJECT, (reader) => this.#forget(reader.u64()));
    // Others' movement: a player's own MSG_MOVE_* relayed (packed GUID, MovementInfo), and a creature's
    // path (SMSG_MONSTER_MOVE), followed through its points from where it is over its time.
    for (const opcode of MOVEMENT_RELAYS) {
      on(opcode, (reader) => {
        const guid = readPackedGuid(reader);
        const object = this.world.objects.get(guid);
        // The player's own movement is its mover's (its teleport comes as MSG_MOVE_TELEPORT_ACK).
        if (!object || guid === this.world.player.guid) return;
        const flags = reader.u32();
        reader.u16(); reader.u32(); // flags2, time
        const position = { x: reader.f32(), y: reader.f32(), z: reader.f32(), facing: reader.f32() };
        object.moveFlags = flags;
        const now = performance.now();
        object.movedAt = now;
        // A packet that names a server path (SPLINE_ENABLED: a bot's heartbeat while it follows one) leaves
        // the running path as it is; only one without it ends the path (Wow.exe 0x6ed990: 0x98b730 stops
        // the spline when the movement info lacks 0x8000000).
        if (flags & SPLINE_ENABLED && object.path && now < object.path.start + object.path.duration) return;
        object.position = position;
        object.path = undefined;
      });
    }
    // A unit boarding or moving on a vehicle (SMSG_MONSTER_MOVE_TRANSPORT): it rides the vehicle at the
    // move's end point; the player's own boarding starts its passenger state (Vehicles below).
    on(OPCODES.SMSG_MONSTER_MOVE_TRANSPORT, (reader) => {
      const { move, transport, seat } = readTransportMove(reader);
      if (!move) return;
      const at = move.end ?? move.start;
      const offset = { x: at.x, y: at.y, z: at.z, facing: move.facing ?? 0 };
      const object = this.world.objects.get(move.guid);
      if (object) object.transport = { guid: transport, offset, seat };
      if (move.guid === this.world.player.guid) this.#board(transport, seat, offset, move.duration);
    });
    on(OPCODES.SMSG_MONSTER_MOVE, (reader) => {
      const move = readMonsterMove(reader);
      // A passenger's own move off its vehicle ends the ride (the exit jump).
      if (move && move.guid === this.world.player.guid && this.vehicle) this.#leaveVehicle();
      const object = move && this.world.objects.get(move.guid);
      if (!move || !object) return;
      // A move of its own takes a passenger off its vehicle (AzerothCore's _ExitVehicle sends the exit
      // as a plain monster move).
      object.transport = undefined;
      const now = performance.now();
      const from = currentPosition(object, now) ?? move.start;
      const facing = (object.path && now < object.path.start + object.path.duration ? pathFacing(object.path, now) : undefined) ?? object.position?.facing ?? 0;
      if (move.stopped) {
        // Where the server stopped it (0x73c8e0): put there, or sent there when farther than pathDistTol.
        object.path = stopPath(from, move.start, object.runSpeed, now, facing);
        object.position = { ...(object.path ? from : move.start), facing };
        return;
      }
      object.position = { ...from, facing: move.facing ?? facing };
      object.path = move.end && move.duration > 0 ? makePath(from, move.points, move.smooth, now, move.duration, move.facing, move.flying) : undefined;
      if (move.end && move.duration <= 0) object.position = { ...move.end, facing: object.position.facing };
      // Once there it keeps the facing it arrived with (or the one the move names).
      if (object.path) object.position.facing = pathFacing(object.path, now + move.duration) ?? object.position.facing;
    });
    // SMSG_ITEM_ENCHANT_TIME_UPDATE (0x6e6330 -> 0x7070e0): u64 item, u32 enchantment slot, u32 seconds,
    // u64 player; the slot runs out that many seconds from now (0 clears it).
    on(OPCODES.SMSG_ITEM_ENCHANT_TIME_UPDATE, (reader) => {
      const item = reader.u64(), slot = reader.u32(), seconds = reader.u32();
      const expiry = this.enchantExpiry.get(item) ?? [];
      expiry[slot] = seconds > 0 ? performance.now() + seconds * 1000 : 0;
      this.enchantExpiry.set(item, expiry);
    });
    // MSG_RANDOM_ROLL (0x6e2e90's case 0x1fb): u32 min, u32 max, u32 result, u64 the roller; the system line
    // RANDOM_ROLL_RESULT(name, result, min, max) once the name is known (0x67d770). Not built: the
    // ignore list's check (0x6b52e0).
    on(OPCODES.MSG_RANDOM_ROLL, (reader) => {
      const min = reader.u32(), max = reader.u32(), result = reader.u32(), roller = reader.u64();
      this.chat.whenNamed(roller, (name) => {
        const format = this.text?.("RANDOM_ROLL_RESULT");
        if (format) this.emit("CHAT_MSG_SYSTEM", formatString(format, name, result, min, max), "", "", "", "", "", 0, 0, "", 0, 0, "");
      });
    });
    // SMSG_SUMMON_REQUEST (0x6d8680 -> 0x513bf0): u64 summoner, u32 area, u32 ms to answer; CONFIRM_SUMMON.
    // A dead player refuses at once (vtable 0x128: CMSG_SUMMON_RESPONSE with 0).
    on(OPCODES.SMSG_SUMMON_REQUEST, (reader) => {
      const summoner = reader.u64(), area = reader.u32(), ms = reader.u32();
      if ((this.world.player.fields.get(F.UNIT_FIELD_HEALTH) ?? 1) === 0) {
        session.send(OPCODES.CMSG_SUMMON_RESPONSE, new PacketWriter().u64(summoner).u8(0).toUint8Array());
        return;
      }
      this.summon = { summoner, area, until: performance.now() + ms };
      this.chat.query(summoner);
      this.emit("CONFIRM_SUMMON");
    });
    // SMSG_CLIENT_CONTROL_UPDATE (0x72d0b0): packed GUID, u8 allowed; for the player, HasFullControl's flag.
    on(OPCODES.SMSG_CLIENT_CONTROL_UPDATE, (reader) => {
      const guid = readPackedGuid(reader);
      const allowed = reader.u8() !== 0;
      if (guid === this.world.player.guid) this.controlled = allowed;
      // Another unit handed over (a vehicle's control seat): the player's input moves it now.
      else if (allowed) this.moving = guid;
      else if (this.moving === guid) this.moving = undefined;
    });
    // SMSG_UPDATE_COMBO_POINTS (0x526530's case 0x39d -> 0x519780): packed GUID of the unit they are on, u8
    // points; kept for GetComboPoints and UNIT_COMBO_POINTS fired for the player (event 0x95).
    on(OPCODES.SMSG_UPDATE_COMBO_POINTS, (reader) => {
      this.combo = { target: readPackedGuid(reader), points: reader.u8() };
      this.emit("UNIT_COMBO_POINTS", "player");
    });
    // A creature's run speed changed (packed GUID, the speed), for the way a stop sends it on.
    on(OPCODES.SMSG_SPLINE_SET_RUN_SPEED, (reader) => {
      const object = this.world.objects.get(readPackedGuid(reader));
      if (object) object.runSpeed = reader.f32();
    });
    // The server measures the client's clock with these; an unanswered request is a desync.
    on(OPCODES.SMSG_TIME_SYNC_REQ, (reader) => {
      const counter = reader.u32();
      session.send(OPCODES.CMSG_TIME_SYNC_RESP, new PacketWriter().u32(counter).u32(Math.floor(performance.now()) >>> 0).toUint8Array());
    });
  }

  /** Where a unit is drawn now and its combat reach (the player: its own position). */
  #placeOf(guid: bigint): { x: number; y: number; z: number; combatReach: number } | undefined {
    const player = this.world.player;
    const fields = guid === player.guid ? player.fields : this.world.objects.get(guid)?.fields;
    const object = this.world.objects.get(guid);
    const at = guid === player.guid ? this.position : object && (currentPosition(object, performance.now()) ?? object.position);
    if (!fields || !at) return undefined;
    const reach = new Float32Array(Uint32Array.of(fields.get(F.UNIT_FIELD_COMBATREACH) ?? 0).buffer)[0]!;
    return { x: at.x, y: at.y, z: at.z, combatReach: reach };
  }

  /** Whether a unit moves now: on a path, or a player's movement flags 0x100d. */
  #moving(guid: bigint): boolean {
    const object = this.world.objects.get(guid);
    if (!object) return false;
    const now = performance.now();
    return (object.path !== undefined && now < object.path.start + object.path.duration) || (ownMovement(object.moveFlags ?? 0) & 0x100d) !== 0;
  }

  /**
   * The player as a vehicle's passenger (Wow.exe's passenger state, player +0xf60: 1-2 boarding, 3 seated):
   * UNIT_ENTERING_VEHICLE on boarding and UNIT_ENTERED_VEHICLE once seated, with the arguments 0x748810
   * builds ("%s%b%s%s%b%d": the unit, the seat's flag 0x20000000, its UISkin, a name, its control flag
   * 0x800, Vehicle.dbc's VehicleUIIndicatorID); leaving fires UNIT_EXITING_VEHICLE and UNIT_EXITED_VEHICLE
   * (0x749650). Not built: the name from the seat's +0xa8 (both events pass ""), other units' events.
   */
  vehicle: { guid: bigint; seat: number; offset: { x: number; y: number; z: number; facing: number }; seated: boolean } | undefined;
  #seatedTimer: ReturnType<typeof setTimeout> | undefined;

  /** The seat record of the player's vehicle seat (Vehicle.dbc -> VehicleSeat.dbc), and the vehicle record. */
  vehicleSeat(): { seat: { flags: number; attachment: number; offset: [number, number, number]; uiSkin: number; flagsB: number; abilityDisplay: number }; vehicle: { flags: number; seats: number[]; uiIndicator: number } } | undefined {
    const ride = this.vehicle;
    const vehicleId = ride ? this.world.objects.get(ride.guid)?.vehicleId : undefined;
    const vehicle = vehicleId !== undefined ? this.maps?.vehicle(vehicleId) : undefined;
    const seat = vehicle && ride ? this.maps?.vehicleSeat(vehicle.seats[ride.seat] ?? 0) : undefined;
    return vehicle && seat ? { seat, vehicle } : undefined;
  }

  #vehicleEvent(event: string): void {
    const info = this.vehicleSeat();
    const skins = ["Natural", "Mechanical"];
    this.emit(event, "player", info && (info.seat.flags & 0x20000000) ? 1 : undefined, info ? skins[info.seat.uiSkin] ?? "" : "", "",
      info && (info.seat.flags & 0x800) ? 1 : undefined, info?.vehicle.uiIndicator ?? 0);
  }

  #board(guid: bigint, seat: number, offset: { x: number; y: number; z: number; facing: number }, duration: number): void {
    const same = this.vehicle?.guid === guid && this.vehicle.seat === seat;
    this.vehicle = { guid, seat, offset, seated: same && this.vehicle!.seated };
    this.petBar.refresh();
    if (same) return;
    clearTimeout(this.#seatedTimer);
    this.#vehicleEvent("UNIT_ENTERING_VEHICLE");
    this.#seatedTimer = setTimeout(() => {
      if (this.vehicle?.guid !== guid) return;
      this.vehicle.seated = true;
      this.#vehicleEvent("UNIT_ENTERED_VEHICLE");
    }, Math.max(0, duration));
  }

  #leaveVehicle(): void {
    if (!this.vehicle) return;
    clearTimeout(this.#seatedTimer);
    this.emit("UNIT_EXITING_VEHICLE", "player");
    this.vehicle = undefined;
    this.moving = undefined;
    this.petBar.refresh();
    this.emit("UNIT_EXITED_VEHICLE", "player", "");
  }

  /**
   * UnitSwitchToVehicleSeat (0x6139b0 -> 0x74ca90): a passenger on a seat with flag 0x4000000 (0x5fb560)
   * asks for another: CMSG_REQUEST_VEHICLE_SWITCH_SEAT (packed vehicle GUID, u8 seat). Not built: the
   * driver's own switch (0x74bb30, CMSG_CHANGE_SEATS_ON_CONTROLLED_VEHICLE with its movement).
   */
  switchSeat(seat: number): void {
    const ride = this.vehicle;
    if (!ride?.seated || ((this.vehicleSeat()?.seat.flags ?? 0) & 0x4000000) === 0) return;
    this.session.send(OPCODES.CMSG_REQUEST_VEHICLE_SWITCH_SEAT, new PacketWriter().packedGuid(ride.guid).u8(seat).toUint8Array());
  }

  /** VehicleExit (0x5fb660): with the seat's flag 0x2000000 (0x5fb560) CMSG_REQUEST_VEHICLE_EXIT, else game message 0x30. */
  exitVehicle(): void {
    if (!this.vehicle?.seated) return;
    if (((this.vehicleSeat()?.seat.flags ?? 0) & 0x2000000) === 0) {
      this.gameMessage(0x30, this.text?.("SPELL_FAILED_CANT_DO_THAT_RIGHT_NOW") ?? "");
      return;
    }
    this.session.send(OPCODES.CMSG_REQUEST_VEHICLE_EXIT, new Uint8Array(0));
  }

  /** A damage number to float over a unit (FloatingText.ts): its GUID, kind, text and colour (undefined: the kind's). */
  damageShown: ((guid: bigint, kind: number, text: string, color: { r: number; g: number; b: number } | undefined) => void) | undefined;

  /**
   * The damage numbers (Wow.exe 0x722340), from the combat log: damage the player or its pet did
   * (0x7190a0, the source's affiliation "mine" with type player or pet), not to the unit the player
   * moves; behind the CVar CombatDamage, a periodic one also behind CombatLogPeriodicSpells, a pet's
   * behind PetMeleeDamage / PetSpellDamage. Kind 2 for a critical hit, else 0. The colour: a swing of
   * the player's the kind's own, a pet's swing 0xffff8400, any spell's 0xffffde00. Not built: the
   * spell attribute test (+0x1c & 0x8000) that counts some spells as swings. Misses: see below.
   */
  #damageNumber(entry: { event: string; source: { guid: string; flags: number }; dest: { guid: string }; params: readonly unknown[] }): void {
    const missed = entry.event === "SWING_MISSED" || entry.event === "SPELL_MISSED" || entry.event === "RANGE_MISSED" || entry.event === "SPELL_PERIODIC_MISSED";
    const swing = entry.event === "SWING_DAMAGE" || entry.event === "SWING_MISSED";
    const spell = !swing && (missed || entry.event === "SPELL_DAMAGE" || entry.event === "RANGE_DAMAGE" || entry.event === "SPELL_PERIODIC_DAMAGE");
    if (!this.damageShown || (!swing && !spell)) return;
    const mine = (entry.source.flags & 0x1) !== 0;
    const pet = (entry.source.flags & 0x3000) !== 0;
    if (!mine || (!pet && (entry.source.flags & 0x400) === 0)) return;
    let dest: bigint;
    try { dest = BigInt(entry.dest.guid); } catch { return; }
    if (dest === (this.moving ?? this.world.player.guid)) return;
    const on = (name: string) => (this.cvar?.(name) ?? "1") !== "0";
    if (!on("CombatDamage")) return;
    if ((entry.event === "SPELL_PERIODIC_DAMAGE" || entry.event === "SPELL_PERIODIC_MISSED") && !on("CombatLogPeriodicSpells")) return;
    if (pet && !on(swing ? "PetMeleeDamage" : "PetSpellDamage")) return;
    const color = swing ? (pet ? { r: 1, g: 0x84 / 255, b: 0 } : undefined) : { r: 1, g: 0xde / 255, b: 0 };
    // A miss (0x71f990): the word COMBAT_TEXT_<type> (the table at 0xadbfdc) in kind 3, an absorb in kind 1
    // (0xa34c20), the same gates and colours.
    if (missed) {
      const type = String(swing ? entry.params[0] : entry.params[3]);
      const word = this.text?.(`COMBAT_TEXT_${type}`);
      if (word) this.damageShown(dest, type === "ABSORB" ? 1 : 3, word, color);
      return;
    }
    const amount = Number(swing ? entry.params[0] : entry.params[3]);
    const critical = Boolean(swing ? entry.params[6] : entry.params[9]);
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.damageShown(dest, critical ? 2 : 0, String(Math.trunc(amount)), color);
  }

  /** What the spell target test reads of a unit (SpellRange.canTarget); undefined when it is not known. */
  #targetFacts(guid: bigint): Omit<RangeTarget, "x" | "y" | "z" | "combatReach" | "moving"> | undefined {
    const player = this.world.player;
    const fields = guid === player.guid ? player.fields : this.world.objects.get(guid)?.fields;
    const object = this.world.objects.get(guid);
    if (!fields || (guid !== player.guid && object?.type !== TYPE_ID.unit && object?.type !== TYPE_ID.player)) return undefined;
    const isPlayer = guid === player.guid || object?.type === TYPE_ID.player;
    const faction = (f: ReadonlyMap<number, number>) => f.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0;
    const r = guid === player.guid ? 5 : this.reaction?.(faction(player.fields), faction(fields));
    return {
      health: fields.get(F.UNIT_FIELD_HEALTH) ?? 0, dynamicFlags: fields.get(F.UNIT_DYNAMIC_FLAGS) ?? 0, unitFlags: fields.get(F.UNIT_FIELD_FLAGS) ?? 0,
      creatureType: isPlayer ? 7 : this.creatures.get(fields.get(3) ?? 0, guid)?.type ?? 0, isPlayer,
      friendly: (r ?? 0) >= 5, attackable: r !== undefined && r <= 4 && !(isPlayer && r === 4),
      inParty: guid === player.guid || this.group.party.includes(guid), inRaid: this.group.raid.some((m) => m.guid === guid),
    };
  }

  /** An object gone: destroyed, out of range, or left behind on another map (its items too, unless kept). */
  #forget(guid: bigint, items = true): void {
    if (items && this.world.items.delete(guid)) this.#itemsChanged();
    // A group member's unit leaving sight (0x6e6020 -> 0x52c760 / 0x573070): its stats start over and are
    // asked for (CMSG_REQUEST_PARTY_MEMBER_STATS); a party slot's PARTY_MEMBER_DISABLE.
    if (this.world.objects.delete(guid) && guid !== this.world.player.guid && this.group.members.some((member) => member.guid === guid)) {
      this.group.stats.delete(guid);
      this.session.send(OPCODES.CMSG_REQUEST_PARTY_MEMBER_STATS, new PacketWriter().u64(guid).toUint8Array());
      for (const token of this.#groupTokens(guid)) if (token.startsWith("party")) this.emit("PARTY_MEMBER_DISABLE", token);
    }
    this.auras.forget(guid);
    this.threat.forget(guid);
    this.melee.forget(guid);
    if (guid === this.world.target) this.select(undefined);
    this.forgotten?.(guid);
  }

  #applyUpdate(payload: Uint8Array): void {
    try {
      for (const block of parseUpdateObject(payload)) this.#apply(block);
    } catch (error) {
      this.log("update object", error);
    }
  }

  #apply(block: UpdateBlock): void {
    const player = this.world.player;
    if (block.guids) {
      // Objects gone out of range: the player's own items never are, but a traded or destroyed one is.
      for (const guid of block.guids) this.#forget(guid);
      return;
    }
    if (block.guid !== player.guid) {
      const known = this.world.objects.get(block.guid);
      // Corpses too: a ghost finds its own by it (Death.ts); the renderer leaves them out. Dynamic
      // objects (a spell's area on the ground) for their visuals (SpellVisuals.ts).
      const isObject = block.objectType === TYPE_ID.unit || block.objectType === TYPE_ID.player || block.objectType === TYPE_ID.gameObject || block.objectType === TYPE_ID.corpse
        || block.objectType === TYPE_ID.dynamicObject;
      return known || isObject ? this.#applyObject(block, known) : this.#applyItem(block);
    }
    if (!block.values) return;
    const values = block.values;
    // A create block sends only the fields that are not zero (Object::BuildValuesUpdate); a values
    // block only the ones that changed.
    const created = block.type === UPDATE_TYPE.create || block.type === UPDATE_TYPE.create2;
    const get = (field: number) => values.get(field) ?? (created ? 0 : undefined);
    if (created) player.fields.clear();
    const statEvents = new Set<string>();
    let questLogMoved = false;
    const equipment: number[] = [];
    let inventoryMoved = false;
    for (const [field, value] of values) {
      if (player.fields.get(field) === value) continue;
      // UNIT_FLAG_IN_COMBAT (0x80000): the player entered or left combat (PLAYER_REGEN_*).
      if (field === F.UNIT_FIELD_FLAGS && !created) {
        const was = ((player.fields.get(field) ?? 0) & 0x80000) !== 0, is = (value & 0x80000) !== 0;
        if (was !== is) queueMicrotask(() => this.emit(is ? "PLAYER_REGEN_DISABLED" : "PLAYER_REGEN_ENABLED"));
      }
      player.fields.set(field, value);
      for (const [from, to, event] of STAT_EVENTS) if (field >= from && field < to) statEvents.add(event);
      if (isVisibleItemEntry(field)) equipment.push(field);
      if (field >= F.PLAYER_FIELD_INV_SLOT_HEAD && field < F.PLAYER_FIELD_KEYRING_SLOT_1) inventoryMoved = true;
      if (field >= F.PLAYER_QUEST_LOG_1_1 && field < F.PLAYER_QUEST_LOG_1_1 + 25 * 5) questLogMoved = true;
    }
    if (questLogMoved) queueMicrotask(() => this.quests.logChanged());
    if (created || values.has(F.UNIT_FIELD_HEALTH) || values.has(F.PLAYER_FLAGS)) queueMicrotask(() => this.death.update());
    const events = new Set<string>();
    const set = <K extends keyof typeof player>(key: K, value: (typeof player)[K] | undefined, event: string) => {
      if (value === undefined || player[key] === value) return;
      player[key] = value;
      events.add(event);
    };
    set("health", get(F.UNIT_FIELD_HEALTH), "UNIT_HEALTH");
    set("maxHealth", get(F.UNIT_FIELD_MAXHEALTH), "UNIT_MAXHEALTH");
    set("level", get(F.UNIT_FIELD_LEVEL), "UNIT_LEVEL");
    const bytes0 = get(F.UNIT_FIELD_BYTES_0);
    // UNIT_FIELD_BYTES_0: race, class, gender, power type.
    if (bytes0 !== undefined) set("powerType", (bytes0 >>> 24) & 0xff, "UNIT_DISPLAYPOWER");
    for (let type = 0; type < 7; type++) {
      const current = get(F.UNIT_FIELD_POWER1 + type);
      const maximum = get(F.UNIT_FIELD_MAXPOWER1 + type);
      const event = POWER_EVENTS[type];
      if (current !== undefined && player.power.get(type) !== current) {
        player.power.set(type, current);
        if (event) events.add(event);
      }
      if (maximum !== undefined && player.maxPower.get(type) !== maximum) {
        player.maxPower.set(type, maximum);
        if (event) events.add(event.replace("UNIT_", "UNIT_MAX"));
      }
    }
    const mainHand = get(F.UNIT_FIELD_BASEATTACKTIME);
    const offHand = get(F.UNIT_FIELD_BASEATTACKTIME + 1);
    if (mainHand !== undefined || offHand !== undefined) {
      player.attackTime = [mainHand ?? player.attackTime?.[0] ?? 0, offHand ?? player.attackTime?.[1] ?? 0];
      events.add("UNIT_ATTACK_SPEED");
    }
    const bytes2 = get(F.UNIT_FIELD_BYTES_2);
    if (bytes2 !== undefined && ((bytes2 >>> 24) & 0xff) !== player.shapeshiftForm) {
      player.shapeshiftForm = (bytes2 >>> 24) & 0xff;
      events.add("UPDATE_SHAPESHIFT_FORM");
      events.add("UPDATE_BONUS_ACTIONBAR");
    }
    set("xp", get(F.PLAYER_XP), "PLAYER_XP_UPDATE");
    set("nextLevelXp", get(F.PLAYER_NEXT_LEVEL_XP), "PLAYER_XP_UPDATE");
    set("restedXp", get(F.PLAYER_REST_STATE_EXPERIENCE), "UPDATE_EXHAUSTION");
    set("money", get(F.PLAYER_FIELD_COINAGE), "PLAYER_MONEY");
    for (const event of statEvents) events.add(event);
    // The pet (UNIT_FIELD_SUMMON / _CHARM): UNIT_PET("player") whenever it changes, and when the player
    // object is created, as the client's pet setter fires it on each change (benilla-wotlk set_pet_tail,
    // 0x5d6a2f). FrameXML hides the character window's pet tab on it when there is nothing to show.
    // That the native client fires it at login is not checked yet.
    const petFields = [F.UNIT_FIELD_SUMMON, F.UNIT_FIELD_SUMMON + 1, F.UNIT_FIELD_CHARM, F.UNIT_FIELD_CHARM + 1];
    if (created || petFields.some((field) => values.has(field))) this.emit("UNIT_PET", "player");
    if (created || values.has(F.UNIT_FIELD_CHARM) || values.has(F.UNIT_FIELD_CHARM + 1)) this.petBar.refresh();
    // An equipment slot changed: PLAYER_EQUIPMENT_CHANGED(slot, hasItem), and the slot's item is looked up.
    for (const field of equipment) {
      const slot = (field - F.PLAYER_VISIBLE_ITEM_1_ENTRYID) / 2 + 1;
      this.emit("PLAYER_EQUIPMENT_CHANGED", slot, player.fields.get(field) ? 1 : undefined);
    }
    if (inventoryMoved) this.#itemsChanged();
    if (equipment.length > 0) {
      events.add("UNIT_INVENTORY_CHANGED");
      void this.items.want().catch((error: unknown) => this.log("item records", error));
      // The server's descriptions (names, quality, tooltips), asked for once per item as the client does.
      for (const field of equipment) { const entry = player.fields.get(field); if (entry) this.itemCache.get(entry); }
    }
    for (const event of events) {
      // Unit events name the unit; the player-only ones have no argument.
      if (event.startsWith("UNIT_")) this.emit(event, "player");
      else this.emit(event);
    }
  }

  /** Item and container objects (TYPEID_ITEM 1, TYPEID_CONTAINER 2): the fields the item tooltips read. */
  /**
   * A unit as the combat log names it: its name and flags (Constants.lua COMBATLOG_OBJECT_*): mine
   * 0x1 or outsider 0x8; friendly 0x10, neutral 0x20 or hostile 0x40 towards the player; player
   * controlled 0x100 or NPC 0x200; player 0x400 or NPC 0x800; the target 0x10000.
   */
  #participant(guid: bigint): CombatParticipant {
    // No unit (a cast at the ground or at nothing): GUID 0, no name, COMBATLOG_OBJECT_NONE.
    if (guid === 0n) return { guid, name: undefined, flags: 0x80000000 };
    const player = this.world.player;
    if (guid === player.guid) return { guid, name: player.name, flags: 0x1 | 0x10 | 0x100 | 0x400 | (this.world.target === guid ? 0x10000 : 0) };
    const unit = this.world.resolveUnit?.(guid);
    const object = this.world.objects.get(guid);
    const isPlayer = object?.type === TYPE_ID.player;
    const r = object ? this.reaction?.(player.fields.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0, object.fields.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0) : undefined;
    const reactionFlag = r === undefined ? 0x20 : r <= 3 ? 0x40 : r === 4 ? 0x20 : 0x10;
    const flags = 0x8 | reactionFlag | (isPlayer ? 0x100 | 0x400 : 0x200 | 0x800) | (this.world.target === guid ? 0x10000 : 0);
    return { guid, name: unit?.name || undefined, flags };
  }

  /**
   * Selects a unit (or nothing): CMSG_SET_SELECTION (GUID u64, 0 for none) and PLAYER_TARGET_CHANGED,
   * as the engine does when the player clicks a unit or presses Escape.
   */
  /**
   * A right click on a unit in the world: a dead unit the player may loot opens its loot
   * (UNIT_DYNFLAG_LOOTABLE 0x1); a living one is selected, and attacked when the player can attack it.
   */
  interact(guid: bigint, canAttack: boolean): void {
    const object = this.world.objects.get(guid);
    // A game object: CGGameObject_C::OnRightClick (Wow.exe 0x711140).
    if (object?.type === TYPE_ID.gameObject) {
      this.gameObjects.rightClick(guid);
      return;
    }
    if (!object || (object.type !== TYPE_ID.unit && object.type !== TYPE_ID.player)) return;
    const dead = object.fields.get(F.UNIT_FIELD_HEALTH) === 0;
    if (dead) {
      // A corpse is looted only while the player stands still (Wow.exe 0x6dac40: movement flags & 0xc010ff,
      // moving, turning, pitching, falling); beyond 5 yards (0xa2e868, 25 squared) the native client
      // would walk there by click-to-move first (0x72b4a0, not built) and else asks all the same.
      // Not built: the player's loot animation (0x7385c0, 0x32).
      if ((this.playerMoveFlags?.() ?? 0) & 0xc010ff) return;
      if ((object.fields.get(F.UNIT_DYNAMIC_FLAGS) ?? 0) & 0x1) this.loot.open(guid);
      return;
    }
    this.select(guid);
    if (canAttack) this.melee.attack(guid);
    else {
      // Gossip first (its options lead on to the vendor and the rest), then quests, then a vendor's list.
      const npcFlags = object.fields.get(F.UNIT_NPC_FLAGS) ?? 0;
      if (npcFlags & 0x3) this.quests.talkTo(guid, npcFlags);
      else if (npcFlags & 0x80) this.merchant.list(guid);
      else if (npcFlags & 0x10) this.trainer.list(guid);
      // A spell click unit (UNIT_NPC_FLAG_SPELLCLICK 0x1000000: vehicles to board) after the other services
      // (Wow.exe 0x6ddbb0: 0x71c570, then CMSG_SPELLCLICK with its GUID at 0x6d2740).
      else if (npcFlags & 0x1000000) this.session.send(OPCODES.CMSG_SPELLCLICK, new PacketWriter().u64(guid).toUint8Array());
    }
  }

  select(guid: bigint | undefined): void {
    // As Wow.exe 0x524bf0: the target before becomes the last target; a unit the player can attack
    // becomes the last enemy, one it can assist the last friend. Changing targets during the auto
    // attack carries the attack to the new one unless stopAutoAttackOnTargetChange is set.
    if (guid === this.world.target) return;
    const before = this.world.target;
    if (before !== undefined) this.world.lastTarget = before;
    if (guid !== undefined) {
      const stance = this.#stance(guid);
      if (stance === "enemy") this.world.lastEnemy = guid;
      else if (stance === "friend") this.world.lastFriend = guid;
    }
    const attacking = this.melee.attacking !== undefined;
    this.world.target = guid;
    this.session.send(OPCODES.CMSG_SET_SELECTION, new PacketWriter().u64(guid ?? 0n).toUint8Array());
    if (guid !== undefined) this.world.resolveUnit?.(guid); // asks for the name now
    this.emit("PLAYER_TARGET_CHANGED");
    if (guid !== undefined && attacking) {
      if (this.cvar?.("stopAutoAttackOnTargetChange") === "1") this.melee.stop();
      else if (this.#stance(guid) === "enemy") this.melee.attack(guid);
    }
  }

  /** The focus (FocusUnit, ClearFocus; Wow.exe 0x51ff20): client side only, PLAYER_FOCUS_CHANGED on a change. */
  setFocus(guid: bigint | undefined): void {
    if (guid === this.world.focus) return;
    this.world.focus = guid;
    if (guid !== undefined) this.world.resolveUnit?.(guid);
    this.emit("PLAYER_FOCUS_CHANGED");
  }

  /** The tokens other than "player" that name a unit now: pet, target, focus, the group's. */
  #tokensOf(guid: bigint): string[] {
    const tokens: string[] = [];
    if (guid === this.world.pet()) tokens.push("pet");
    if (guid === this.world.target) tokens.push("target");
    if (guid === this.world.focus) tokens.push("focus");
    tokens.push(...this.#groupTokens(guid));
    return tokens;
  }

  /**
   * A group member out of sight: what the group list and SMSG_PARTY_MEMBER_STATS told, race and class
   * from the name query (asked for here when not known yet).
   */
  #memberView(guid: bigint): UnitState | undefined {
    const member = this.group.member(guid);
    if (!member) return undefined;
    const stats = this.group.stats.get(guid);
    const details = this.chat.detailsOf(guid);
    if (!details) this.chat.query(guid);
    const powerType = stats?.powerType;
    return {
      guid, name: member.name, race: details?.race ?? 0, classId: details?.classId ?? 0, gender: details?.gender ?? 0,
      level: stats?.level ?? 0, health: stats?.health, maxHealth: stats?.maxHealth, powerType,
      power: new Map(powerType !== undefined && stats?.power !== undefined ? [[powerType, stats.power]] : []),
      maxPower: new Map(powerType !== undefined && stats?.maxPower !== undefined ? [[powerType, stats.maxPower]] : []),
      fields: new Map(), shapeshiftForm: 0, attackTime: undefined, isPlayer: true,
    };
  }

  /** The party and raid tokens of a unit (party1-4, raid1-40). */
  #groupTokens(guid: bigint): string[] {
    const tokens: string[] = [];
    const slot = this.group.party.indexOf(guid);
    if (slot >= 0 && guid !== 0n) tokens.push(`party${slot + 1}`);
    const index = this.group.raid.findIndex((member) => member.guid === guid);
    if (index >= 0) tokens.push(`raid${index + 1}`);
    return tokens;
  }

  /**
   * The events for a member's new stats (the comparison 0x6cba60, 0x6cf740): what changed, for each of
   * their tokens; PARTY_MEMBER_ENABLE / DISABLE when they come online or go offline.
   */
  #memberStatsChanged(guid: bigint, before: MemberStats | undefined): void {
    const after = this.group.stats.get(guid);
    if (!after) return;
    const tokens = this.#groupTokens(guid);
    const differs = (key: keyof MemberStats) => before?.[key] !== after[key];
    for (const token of tokens) {
      if (differs("health")) this.emit("UNIT_HEALTH", token);
      if (differs("maxHealth")) this.emit("UNIT_MAXHEALTH", token);
      if (differs("powerType")) this.emit("UNIT_DISPLAYPOWER", token);
      const power = POWER_EVENTS[after.powerType ?? 0];
      if (power && differs("power")) this.emit(power, token);
      if (power && differs("maxPower")) this.emit(power.replace("UNIT_", "UNIT_MAX"), token);
      if (differs("level")) this.emit("UNIT_LEVEL", token);
      if (after.auras !== before?.auras) this.emit("UNIT_AURA", token);
    }
    const online = (stats: MemberStats | undefined) => stats?.status === undefined ? undefined : (stats.status & 1) !== 0;
    if (online(before) !== online(after) && online(after) !== undefined) {
      for (const token of tokens) if (token.startsWith("party")) this.emit(online(after) ? "PARTY_MEMBER_ENABLE" : "PARTY_MEMBER_DISABLE", token);
    }
  }

  /** A game message by number (GameMessages.ts, FUN_005216f0). */
  gameMessage(index: number, ...args: (string | number)[]): string | undefined {
    return showGameMessage({
      text: (name) => this.text?.(name),
      emit: (event, ...eventArgs) => this.emit(event, ...eventArgs),
      chatEvent: (type) => CHAT_EVENT_NAMES.get(type),
    }, index, ...args);
  }

  /** Whether the player can attack a unit (CanAttack, 0x729740) or assist it (0x7293d0), by the factions' reaction. */
  #stance(guid: bigint): "enemy" | "friend" | undefined {
    const object = this.world.objects.get(guid);
    if (!object || (object.type !== TYPE_ID.unit && object.type !== TYPE_ID.player)) return undefined;
    const r = this.reaction?.(object.fields.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0, this.world.player.fields.get(F.UNIT_FIELD_FACTIONTEMPLATE) ?? 0);
    if (r === undefined) return undefined;
    if (r >= 5) return "friend";
    return object.type === TYPE_ID.player && r === 4 ? undefined : "enemy";
  }

  /** A unit, player or game object: its fields and where it is. */
  #applyObject(block: UpdateBlock, known: WorldObject | undefined): void {
    const created = block.type === UPDATE_TYPE.create || block.type === UPDATE_TYPE.create2;
    let object = known;
    if (!object || created) {
      object = { guid: block.guid, type: block.objectType ?? known?.type ?? 0, fields: new Map(), position: undefined, path: undefined };
      this.world.objects.set(block.guid, object);
      // A party member's unit coming into sight (0x6e1d70 -> 0x52c760 with 1): PARTY_MEMBER_ENABLE.
      if (!known) for (const token of this.#groupTokens(block.guid)) if (token.startsWith("party")) this.emit("PARTY_MEMBER_ENABLE", token);
    }
    // A quest giver coming into view is asked for its status (the marker over its head).
    if (created && ((block.values?.get(F.UNIT_NPC_FLAGS) ?? 0) & 0x2)) {
      this.session.send(OPCODES.CMSG_QUESTGIVER_STATUS_QUERY, new PacketWriter().u64(block.guid).toUint8Array());
    }
    // A game object asks for its template as it is created (CGGameObject_C::PostInit, Wow.exe 0x712f30):
    // a right click on it needs the template (GameObjects.canUse), and the first one must not miss it.
    if (created && object.type === TYPE_ID.gameObject) this.gameObjects.info(block.values?.get(3) ?? 0, block.guid);
    if (block.values) {
      const changed = new Set<number>();
      const flagsBefore = object.fields.get(F.UNIT_FIELD_FLAGS) ?? 0;
      const healthBefore = created ? undefined : object.fields.get(F.UNIT_FIELD_HEALTH);
      for (const [field, value] of block.values) {
        if (object.fields.get(field) !== value) changed.add(field);
        object.fields.set(field, value);
      }
      // A unit that died: the client's own UNIT_DIED entry, no source, the unit as destination (UnitDied.ts).
      const isUnit = object.type === TYPE_ID.unit || object.type === TYPE_ID.player;
      if (isUnit && changed.has(F.UNIT_FIELD_HEALTH) && makesUnitDied({
        healthBefore, healthAfter: object.fields.get(F.UNIT_FIELD_HEALTH),
        isPlayer: object.type === TYPE_ID.player,
        creatureTypeFlags: object.type === TYPE_ID.unit ? this.creatures.get(object.fields.get(3) ?? 0, block.guid)?.typeFlags : undefined,
      })) {
        const none = this.#participant(0n), dead = this.#participant(block.guid);
        this.combatLog.add({
          timestamp: Date.now() / 1000, event: "UNIT_DIED", params: [],
          source: { guid: combatGuid(none.guid), name: none.name, flags: none.flags },
          dest: { guid: combatGuid(dead.guid), name: dead.name, flags: dead.flags },
        });
      }
      // A unit the player owns (its UNIT_FIELD_CHARMEDBY, else UNIT_FIELD_SUMMONEDBY) gaining or losing
      // UNIT_FLAG_PET_IN_COMBAT (0x800): the pet's attack state (IsPetAttackActive) and PET_ATTACK_START /
      // PET_ATTACK_STOP (the flags handler 0x73c330 -> 0x5d30a0).
      const flagsNow = object.fields.get(F.UNIT_FIELD_FLAGS) ?? 0;
      if (!created && changed.has(F.UNIT_FIELD_FLAGS) && ((flagsBefore ^ flagsNow) & 0x800) !== 0) {
        const word = (field: number) => (BigInt((object.fields.get(field + 1) ?? 0) >>> 0) << 32n) | BigInt((object.fields.get(field) ?? 0) >>> 0);
        const charmer = word(F.UNIT_FIELD_CHARMEDBY);
        if ((charmer !== 0n ? charmer : word(F.UNIT_FIELD_SUMMONEDBY)) === this.world.player.guid) {
          this.petBar.attacking = (flagsNow & 0x800) !== 0;
          this.emit(this.petBar.attacking ? "PET_ATTACK_START" : "PET_ATTACK_STOP");
        }
      }
      // The target's and the focus's changes reach their frames, as the engine's unit events do (one
      // event for each token naming the unit).
      for (const token of created ? [] : this.#tokensOf(block.guid)) {
        if (changed.has(F.UNIT_FIELD_HEALTH)) this.emit("UNIT_HEALTH", token);
        if (changed.has(F.UNIT_FIELD_MAXHEALTH)) this.emit("UNIT_MAXHEALTH", token);
        if (changed.has(F.UNIT_FIELD_LEVEL)) this.emit("UNIT_LEVEL", token);
        if (changed.has(F.UNIT_FIELD_FACTIONTEMPLATE)) this.emit("UNIT_FACTION", token);
        for (let i = 0; i < 7; i++) {
          const event = POWER_EVENTS[i];
          if (event && (changed.has(F.UNIT_FIELD_POWER1 + i) || changed.has(F.UNIT_FIELD_MAXPOWER1 + i))) {
            this.emit(event, token);
            this.emit(`UNIT_MAX${event.slice(5)}`, token);
          }
        }
        if (changed.has(F.UNIT_FIELD_DISPLAYID)) this.emit("UNIT_MODEL_CHANGED", token);
      }
    }
    if (block.position) {
      const { flags, spline, runSpeed, transport, vehicleId, ...position } = block.position;
      object.transport = transport;
      if (vehicleId !== undefined) object.vehicleId = vehicleId;
      object.position = position;
      if (runSpeed !== undefined) object.runSpeed = runSpeed;
      object.path = spline ? splinePath(spline, performance.now()) : undefined;
      if (flags !== undefined) object.ungrounded = (flags & UNGROUNDED_FLAGS) !== 0;
    }
  }

  #applyItem(block: UpdateBlock): void {
    if (!block.values) return;
    const created = block.type === UPDATE_TYPE.create || block.type === UPDATE_TYPE.create2;
    if (created && block.objectType !== OBJECT_TYPE.item && block.objectType !== OBJECT_TYPE.container) return;
    const fields = created ? new Map<number, number>() : this.world.items.get(block.guid);
    if (!fields) return;
    for (const [field, value] of block.values) fields.set(field, value);
    this.world.items.set(block.guid, fields);
    this.#itemsChanged();
  }

  #itemEventQueued = false;
  /** One UNIT_INVENTORY_CHANGED for all item changes of a frame. */
  #itemsChanged(): void {
    if (this.#itemEventQueued) return;
    this.#itemEventQueued = true;
    queueMicrotask(() => {
      this.#itemEventQueued = false;
      this.emit("UNIT_INVENTORY_CHANGED", "player");
      this.#bagsChanged();
      // The durability figure (0x5e90d0, InventoryAlerts.ts).
      const alerts = inventoryAlerts(this.world, this.inventory);
      if (alerts.some((alert, i) => alert !== this.inventoryAlerts[i])) { this.inventoryAlerts = alerts; this.emit("UPDATE_INVENTORY_ALERTS"); }
      this.emit("UPDATE_INVENTORY_DURABILITY");
      // Slots whose item or reagent count changed (0x5aa5c0, ActionCounts.ts).
      for (const slot of this.#actionCountWatch.changed(this.actionCounts)) this.emit("ACTIONBAR_SLOT_CHANGED", slot);
    });
  }

  /** BAG_UPDATE(bag) for each bag whose contents changed; the items in them are looked up. */
  #bagsChanged(): void {
    const now = this.inventory.signatures();
    const entries: number[] = [];
    now.forEach((signature, bag) => {
      if (signature === this.#bagSignatures[bag]) return;
      this.emit("BAG_UPDATE", bag);
      for (let slot = 1; slot <= this.inventory.bagSize(bag); slot++) {
        const entry = this.inventory.bagItem(bag, slot)?.entry;
        if (entry) entries.push(entry);
      }
      const own = this.inventory.bag(bag)?.entry;
      if (own) entries.push(own);
    });
    this.#bagSignatures = now;
    if (entries.length === 0) return;
    void this.items.want(entries).catch((error: unknown) => this.log("item records", error));
    for (const entry of entries) this.itemCache.get(entry);
  }

  /** Tells the interface, or holds the event until it runs. */
  /** Once a frame: the threat events owed, for each token naming their unit (the client's 0x6143f0). */
  frame(): void {
    this.melee.frame(performance.now());
    for (const [guid, event] of this.threat.drain()) {
      for (const token of ["player", "target", "mouseover"] as const) {
        if (this.world.guidOf(token) === guid) this.emit(event, token);
      }
    }
  }

  /** Browser parts that follow the interface's events (the training panel); each gets every event. */
  readonly watchers = new Set<(event: string, args: readonly (string | number | boolean | undefined)[]) => void>();

  emit(event: string, ...args: (string | number | boolean | undefined)[]): void {
    if (this.#closed) return;
    for (const watcher of this.watchers) watcher(event, args);
    if (this.#fire) this.#fire(event, ...args);
    else this.#backlog.push([event, args]);
    // The player's current spell or auto attack changed: the action bars look again (Wow.exe 0x53b480
    // fires ACTIONBAR_UPDATE_STATE, then CURRENT_SPELL_CAST_CHANGED; it is called from the spell
    // system, 0x805330 / 0x8054f0 / 0x80cce0, and three packet paths not mapped in detail).
    if ((PLAYER_SPELL_STATES.has(event) && args[0] === "player") || event === "PLAYER_ENTER_COMBAT" || event === "PLAYER_LEAVE_COMBAT") {
      this.emit("ACTIONBAR_UPDATE_STATE");
      this.emit("CURRENT_SPELL_CAST_CHANGED");
    }
  }

  /** The world interface runs: held events reach it now, in order, and later ones directly. */
  attach(fire: (event: string, ...args: (string | number | boolean | undefined)[]) => void): void {
    this.#fire = fire;
    for (const [event, args] of this.#backlog.splice(0)) fire(event, ...args);
  }

  /** The interface goes (ReloadUI): events wait in the backlog until the next `attach`. */
  detach(): void {
    this.#fire = undefined;
  }

  /** CMSG_PLAYER_LOGIN; resolves when the server has placed the character in the world. */
  async login(guid: bigint): Promise<WorldPosition> {
    const verified = this.session.waitFor(OPCODES.SMSG_LOGIN_VERIFY_WORLD);
    const failed = this.session.waitFor(OPCODES.SMSG_CHARACTER_LOGIN_FAILED);
    this.session.send(OPCODES.CMSG_PLAYER_LOGIN, new PacketWriter().u64(guid).toUint8Array());
    const first = await Promise.race([verified.then((packet) => ({ packet, ok: true })), failed.then((packet) => ({ packet, ok: false }))]);
    // The other wait stays pending until the session ends; it must not count as an unhandled rejection.
    verified.catch(() => undefined);
    failed.catch(() => undefined);
    if (!first.ok) throw new CharacterLoginError(first.packet.payload[0] ?? 0);
    const reader = new PacketReader(first.packet.payload);
    this.position = { map: reader.u32(), x: reader.f32(), y: reader.f32(), z: reader.f32(), facing: reader.f32() };
    this.placements++;
    this.world.player.map = this.position.map;
    // The account data's readers start once the character is in (the native client asks for the
    // account's types already on the glue screens, 0x6b94c0).
    this.#loadAccountData();
    return this.position;
  }

  /** The character's session is over for this client: no packet reaches it, no event leaves it. */
  close(): void {
    for (const stop of this.#stop.splice(0)) stop();
    this.#fire = undefined;
    this.#closed = true;
    this.#backlog.length = 0;
  }
}

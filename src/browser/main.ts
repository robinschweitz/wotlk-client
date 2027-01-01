// The page: picks the locale, loads the client's GlueXML of that locale through the gateway and runs
// it like the engine does, drawing every frame. When a character enters the world, GlueXML is torn
// down and the client's FrameXML is started in a fresh Lua state, as the native client does.

import { groupBlipCell, parseTranslate, questBlipCell } from "../render/MinimapDraw.ts";
import { OPCODES, UNIT_FIELDS } from "../generated/protocol.ts";
import { PacketWriter } from "../net/PacketWriter.ts";
import { Mouseover } from "../world/Mouseover.ts";
import { currentPosition, ownMovement } from "../world/ObjectMovement.ts";
import { idleInput, type InputState, type VideoCaps } from "../client/CommonApi.ts";
import { CharacterTables } from "../data/CharacterTables.ts";
import { WorldTables } from "../data/WorldTables.ts";
import { CVars } from "../glue/CVars.ts";
import { installGlueApi } from "../glue/GlueApi.ts";
import { GlueSession } from "../glue/GlueSession.ts";
import { CreationTables } from "../glue/CharacterCreation.ts";
import { isClientLocale, type ClientLocale } from "../locale/ClientLocale.ts";
import { WebSocketByteStream } from "../net/ByteStream.ts";
import { decodeBlp } from "../render/Blp.ts";
import { Input } from "../render/Input.ts";
import { Fonts, TextRenderer } from "../render/Text.ts";
import { UiRenderer } from "../render/UiRenderer.ts";
import { createInterface } from "../ui/Interface.ts";
import { Layout } from "../ui/Layout.ts";
import { FontString, Frame, Texture, isA, type Region } from "../ui/objects.ts";
import type { UiRuntime } from "../ui/UiRuntime.ts";
import { installWorldApi, worldStart } from "../world/WorldApi.ts";
import type { EngineTables } from "../gateway/EngineTables.ts";
import type { SpellRecord } from "../gateway/SpellRecords.ts";
import type { ItemRecord } from "../gateway/ItemRecords.ts";
import { macroIconLists } from "../world/Macros.ts";
import { accountDataOf } from "../world/AccountData.ts";
import type { WorldClient } from "../world/WorldClient.ts";
import { TYPE_ID, type WorldObject } from "../world/WorldState.ts";
import { isBossCreature, reaction, selectionColor } from "../world/Units.ts";
import { TabTargeting, UNIT_FLAGS_NEVER_ATTACKABLE } from "../world/TabTarget.ts";
import { unitLabels, type WorldLabel } from "../world3d/UnitNames.ts";
import { FloatingTexts, floatingState } from "../world3d/FloatingText.ts";
import { AddOns, type AddOnEntry } from "../world/AddOns.ts";
import { guardPlaceholders, installMissingGlobals, installMissingMethods } from "../client/ClientApi.ts";
import { Bindings } from "../world/Bindings.ts";
import { Automation } from "./Automation.ts";
import { linkAgent, testPage } from "./AgentLink.ts";
import { DrawPace } from "./DrawPace.ts";
import { WorldView } from "../world3d/WorldView.ts";
import { formatString } from "../world/UnitTooltip.ts";
import { Cursors, DEFAULT_CURSOR } from "./Cursors.ts";
import { cursorFileById } from "../ui/cursorFiles.ts";
import { worldCursor } from "../world/WorldCursor.ts";
import { ModelScene, type SceneFrame } from "../world3d/ModelScene.ts";
import type { ModelState } from "../ui/modelFrames.ts";
import { SpellVisuals } from "../world/SpellVisuals.ts";
import { SpellVisualTables } from "../data/SpellVisualTables.ts";
import { LoadingScreen } from "./LoadingScreen.ts";
import { AreaTriggers } from "../world/AreaTriggers.ts";
import { Nameplates } from "../world/Nameplates.ts";
import { greyLevel } from "../world/QuestApi.ts";
import { Dbc } from "../data/Dbc.ts";
import { Mover } from "../world3d/Mover.ts";
import { installMovementApi } from "../world3d/MovementApi.ts";
import { installRealmLogApi, type LogSwitches } from "../world/RealmLogApi.ts";

const LOCALE_KEY = "wotlk-web.locale";

/** What the page's WebGL2 context offers, in the terms of the client's video options. */
function videoCaps(canvas: HTMLCanvasElement): VideoCaps {
  const gl = canvas.getContext("webgl2");
  const anisotropy = gl?.getExtension("EXT_texture_filter_anisotropic");
  return {
    anisotropic: Boolean(anisotropy),
    pixelShaders: Boolean(gl),
    vertexShaders: Boolean(gl),
    trilinear: Boolean(gl),
    // The browser composes the page; there is no swap chain to choose.
    tripleBuffering: false,
    maxAnisotropy: anisotropy ? Number(gl!.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1,
    // The pointer is the system's (CSS) cursor.
    hardwareCursor: true,
  };
}
const gateway = import.meta.env.VITE_GATEWAY_ORIGIN;
const status = document.getElementById("status")!;

function show(message: string): void {
  status.textContent = message;
  status.hidden = false;
}

/** The locale: the URL (`?locale=deDE`) or the last choice; otherwise the player picks one. */
function chosenLocale(): ClientLocale | undefined {
  const fromUrl = new URLSearchParams(location.search).get("locale");
  if (isClientLocale(fromUrl)) return fromUrl;
  let saved: string | null = null;
  try { saved = localStorage.getItem(LOCALE_KEY); } catch { /* storage blocked */ }
  return isClientLocale(saved) ? saved : undefined;
}

function chooseLocale(): void {
  const chooser = document.getElementById("locale-chooser")!;
  chooser.hidden = false;
  for (const button of chooser.querySelectorAll<HTMLButtonElement>("button[data-locale]")) {
    button.addEventListener("click", () => {
      try { localStorage.setItem(LOCALE_KEY, button.dataset["locale"]!); } catch { /* the URL still works */ }
      location.search = `?locale=${button.dataset["locale"]}`;
    });
  }
}

/** The shown Model frames with a model, bottom first, in canvas pixels (the layout's units are 768 per canvas height). */
function modelFrames(shown: Mounted): SceneFrame[] {
  const frames: SceneFrame[] = [];
  const unit = shown.renderer.gl.drawingBufferHeight / 768;
  for (const frame of shown.ui.runtime.frames) {
    if (!isA(frame.type, "Model")) continue;
    const state = frame.state.get("model") as ModelState | undefined;
    if (!state?.path || !frame.isVisible()) continue;
    const rect = shown.layout.rect(frame);
    if (!rect) continue;
    frames.push({ state, x: Math.round(rect.left * unit), y: Math.round(rect.bottom * unit), width: Math.round(rect.width * unit), height: Math.round(rect.height * unit) });
  }
  return frames;
}

/** One running interface (GlueXML or FrameXML) on the page's canvas. */
interface Mounted {
  readonly screen: "glue" | "world";
  /** The 3D world under the world interface (Milestone 2), and the player's own movement in it. */
  world3d?: WorldView;
  mover?: Mover;
  /** The glue screens' Model frames in 3D (the login and character select backgrounds). */
  scene?: ModelScene | undefined;
  readonly ui: ReturnType<typeof createInterface>;
  readonly layout: Layout;
  readonly renderer: UiRenderer;
  readonly input: Input;
  dispose(): void;
}

/** What one locale's client is while it runs; a language switch disposes it and boots the other. */
interface Running {
  readonly locale: ClientLocale;
  view(): Mounted | undefined;
  client(): WorldClient | undefined;
  /** In the world: leave the game through the client's own dialog, then `then`; false elsewhere. */
  quit(then: () => void): boolean;
  accountName(): string | undefined;
  dispose(): void;
}

async function boot(locale: ClientLocale, carry: { accountName?: string | undefined } = {}): Promise<void> {
  if (!gateway) throw new Error("VITE_GATEWAY_ORIGIN is not set (see .env.example)");
  const fileUrl = (path: string) => `${gateway}/v1/${locale}/file?path=${encodeURIComponent(path)}`;
  const read = async (path: string): Promise<Response | undefined> => {
    const response = await fetch(fileUrl(path));
    if (response.status === 404) return undefined;
    if (!response.ok) throw new Error(`gateway answered ${response.status} for ${path}`);
    return response;
  };
  const readBytes = async (path: string) => {
    const response = await read(path);
    return response ? new Uint8Array(await response.arrayBuffer()) : undefined;
  };

  // The client's own mouse pointer images, and the world's choice for the unit under the pointer.
  const cursors = new Cursors(readBytes);
  let worldCursorOf: ((guid: bigint) => number | string | undefined) | undefined;
  let attacksOnInteract: (guid: bigint) => boolean = () => false;

  show("Loading…");
  // Race, class and zone names of the character list, in this locale.
  const tables = CharacterTables.load(locale, readBytes);
  // Character creation's tables load in the background; the create screen comes after a login.
  let creationTables: CreationTables | undefined;
  CreationTables.load(readBytes).then((loaded) => { creationTables = loaded; }, (error: unknown) => report("glue", "character creation tables", error));
  const defaults = fetch(`${gateway}/v1/${locale}/cvar-defaults`).then(async (response) => {
    if (!response.ok) throw new Error(`gateway answered ${response.status} for the CVar defaults`);
    return new Map(Object.entries(await response.json() as Record<string, string>));
  });
  const engineTables = fetch(`${gateway}/v1/engine-tables`).then(async (response) => {
    if (!response.ok) throw new Error(`gateway answered ${response.status} for the engine tables`);
    return await response.json() as EngineTables;
  });
  const configResponse = await fetch(`${gateway}/v1/config`);
  const config = configResponse.ok ? new Map(Object.entries(await configResponse.json() as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v])) : new Map<string, string>();

  const cvars = new CVars(config, locale, await defaults);
  // The account name stays across a language switch (SPEC-M1 4.3: the login screen has it filled in).
  if (carry.accountName) cvars.set("accountName", carry.accountName);
  const inputState: InputState = idleInput();
  const fonts = new Fonts(fileUrl);
  const text = new TextRenderer(fonts);
  const screen = () => ({ width: canvas.width, height: canvas.height });
  let current: Mounted | undefined;
  let worldClient: WorldClient | undefined;
  /** The client's placement count the 3D world last took (WorldClient.placements). */
  let placementsSeen = 0;
  /** The unit the mover moved last frame (a driven vehicle), to notice the control passing. */
  let drivenSeen: bigint | undefined;
  /** After the 3D world is drawn each frame: what follows it (the nameplates). */
  let afterWorldRender: (() => void) | undefined;
  /** A language switch waits for the character to leave the game (Running.quit). */
  let afterQuit: (() => void) | undefined;
  /** Writes the world's SavedVariables and AddOns.txt (Wow.exe 0x5F5620 at logout); set while in the world. */
  let saveAddOns: (() => Promise<void>) | undefined;

  /** Loads an interface's TOC, its fonts and runs it; `install` gives it its engine functions first. */
  const readText = async (path: string) => (await read(path))?.text();
  /** `prepare` runs after the TOC's files are fetched and before they run (the world fetches its add-ons there). */
  const mount = async (screen: Mounted["screen"], toc: string, install: (runtime: UiRuntime) => void,
    prepare?: (ui: ReturnType<typeof createInterface>) => Promise<void>): Promise<Mounted> => {
    const ui = createInterface();
    install(ui.runtime);
    ui.runtime.onError = (error) => report("lua", error.message);
    automation?.attachInterface(ui.runtime);
    const order = await ui.loader.fetchToc(toc, readText);
    await prepare?.(ui);
    const failedFonts = await fonts.load(ui.loader.fontFiles());
    if (failedFonts.length > 0) console.warn(`[fonts] could not load ${failedFonts.join(", ")}`);
    const lookup = (name: string): Region | undefined => {
      ui.runtime.lua.getGlobal(name);
      const object = ui.runtime.objectAt(-1);
      ui.runtime.lua.pop(1);
      return object instanceof Frame || object instanceof Texture || object instanceof FontString ? object : undefined;
    };
    const layout = new Layout({ left: 0, bottom: 0, width: 768 * canvas.width / canvas.height, height: 768 }, text, lookup);
    // GetLeft, GetWidth & co. answer in the region's own scale.
    ui.layout = {
      rect: (region) => {
        // Scripts change the interface and ask for sizes in the same frame (SetText, then GetHeight):
        // they must see the current layout, not the one cached for the last drawn frame.
        layout.invalidate();
        const rect = layout.rect(region);
        if (!rect) return undefined;
        const scale = layout.scaleOf(region);
        return { left: rect.left / scale, bottom: rect.bottom / scale, width: rect.width / scale, height: rect.height / scale };
      },
      stringWidth: (fontString, wrapWidth) => text.width(fontString, wrapWidth),
      stringHeight: (fontString) => text.height(fontString, fontString.width || undefined),
    };
    const started = performance.now();
    ui.loader.run(order);
    console.info(`[ui] ${toc}: ${order.length} files, ${ui.runtime.frames.length} frames in ${Math.round(performance.now() - started)} ms`);
    const renderer = new UiRenderer(canvas, ui.runtime, layout, text, async (path) => {
      const bytes = await readBytes(path);
      return bytes ? decodeBlp(bytes, path) : undefined;
    });
    const input = new Input(canvas, ui.runtime, renderer, inputState);
    const scene = screen === "glue" ? new ModelScene(renderer.gl, readBytes) : undefined;
    if (scene) scene.log = (message, error) => report("glue models", message, error);
    return {
      screen, ui, layout, renderer, input, scene,
      dispose: () => { input.dispose(); scene?.dispose(); renderer.dispose(); ui.runtime.close(); },
    };
  };

  // ------------------------------------------------------------------ the world
  /** Set once the glue screens can be started again (below). */
  let leaveWorldHook: ((quit: boolean) => void) | undefined;
  /** `reload`: the same character again after ReloadUI, not a new login (no channel joins, no world-wide queries). */
  const enterWorld = async (client: WorldClient, reload = false) => {
    // SPEC-M1 5: the world interface within 5 s of the server's confirmation (SMSG_LOGIN_VERIFY_WORLD).
    performance.mark("world-confirmed");
    worldClient = client;
    client.onEnded = (quit) => leaveWorldHook?.(quit);
    // A cancelled quit is no switch: a later one must not change the language.
    client.onLogoutCancelled = () => { afterQuit = undefined; };
    client.log = (message, error) => report("world", message, error);
    automation?.attachSession(client.session);
    // The map's loading screen with a tip covers the page until the ground under the character is there.
    const loading = new LoadingScreen({
      read: readBytes, locale, fileUrl: (path) => `${gateway}/v1/${locale}/file?path=${encodeURIComponent(path)}`,
      cvar: (name) => cvars.get(name), setCvar: (name, value) => cvars.set(name, value),
    }, document.body);
    void loading.show(client.world.player.map, true).catch((error: unknown) => report("world", "loading screen", error));
    status.hidden = true;
    const glue = current;
    current = undefined;
    glueRuntime = undefined;
    glue?.dispose();
    const [characters, worldTables, engine] = await Promise.all([tables, WorldTables.load(locale, readBytes), engineTables]);
    loading.progress = 0.25;
    client.languageName = (id) => worldTables.languageName(id);
    client.lockRecord = (id) => worldTables.lock(id);
    // An instance's name with its difficulty (Wow.exe 0x4fe070): DUNGEON_NAME_WITH_DIFFICULTY when the map has a difficulty name.
    client.instanceName = (map, difficulty) => {
      const name = worldTables.mapName(map);
      const key = worldTables.mapDifficulty(map, difficulty)?.difficultyString;
      const shown = key ? client.text?.(key) : undefined;
      const format = shown ? client.text?.("DUNGEON_NAME_WITH_DIFFICULTY") : undefined;
      return name && format && shown ? formatString(format, name, shown) : name;
    };
    client.maps = {
      flags: (map) => worldTables.mapFlags(map), instanceType: (map) => worldTables.instanceType(map), name: (map) => worldTables.mapName(map),
      difficultyKey: (map, difficulty) => worldTables.mapDifficulty(map, difficulty)?.difficultyString,
      encounters: (map, difficulty, mask) => worldTables.encounters(map, difficulty, mask),
      vehicle: (id) => worldTables.vehicle(id), vehicleSeat: (id) => worldTables.vehicleSeat(id), vehicleIndicator: (id) => worldTables.vehicleIndicator(id),
    };
    client.reaction = (ours, theirs) => reaction(worldTables, ours, theirs);
    client.cvar = (name) => cvars.get(name);
    client.channels.configure(worldTables.chatChannels(), worldTables.emotes());
    // Spells are named from the locale's Spell.dbc through the gateway; the book's tabs from the client.
    const spellsReady = client.spells.configure(
      async (ids) => {
        const response = await fetch(`${gateway}/v1/${locale}/spells?ids=${ids.join(",")}`);
        if (!response.ok) throw new Error(`gateway answered ${response.status} for spell records`);
        return await response.json() as SpellRecord[];
      },
      // The General tab as Wow.exe's SpellBookFrame.cpp makes it.
      { nameKey: "GENERAL_SPELLS", icon: "Interface\\Icons\\Ability_Kick" },
      worldTables.talentTabs(client.world.player.classId));
    // Equipped and action bar items: class and icon from the locale's Item.dbc through the gateway.
    const itemsReady = client.items.configure(async (ids) => {
      const response = await fetch(`${gateway}/v1/${locale}/items?ids=${ids.join(",")}`);
      if (!response.ok) throw new Error(`gateway answered ${response.status} for item records`);
      return await response.json() as ItemRecord[];
    }).then(() => client.items.want(client.spells.itemActions()));
    let addOns: AddOns | undefined;
    let bindings: Bindings | undefined;
    // The movement and camera functions reach these once the 3D world runs (below).
    const controls: { mover?: Mover; view?: WorldView; nearest?: (mode: number, reverse: boolean) => void; interact?: (guid: bigint) => void } = {};
    const self: WorldObject = { guid: client.world.player.guid, type: TYPE_ID.player, fields: client.world.player.fields, position: undefined, path: undefined };
    // The macro icon lists (Macros.macroIconLists) from the gateway's listing of Interface\Icons.
    let macroIcons: { macro: string[]; item: string[] } | undefined;
    void fetch(`${gateway}/v1/${locale}/icons`).then((response) => (response.ok ? response.json() as Promise<string[]> : []))
      .then((files) => { macroIcons = macroIconLists(files); }, (error: unknown) => report("macro icons", "the icon list", error));
    const world = await mount("world", "Interface\\FrameXML\\FrameXML.toc", (runtime) => { installWorldApi(runtime, {
      locale, cvars, input: inputState, screen, videoCaps: () => videoCaps(canvas),
      world: client.world, characters, tables: worldTables, latency: () => client.session.latency,
      engine, chat: client.chat, spells: client.spells, channels: client.channels, items: client.items, itemCache: client.itemCache, inventory: client.inventory, cursor: client.cursor, casting: client.casting, logout: client.logout, calendar: client.calendar,
      select: (guid) => client.select(guid), creature: (entry) => client.creatures.get(entry, 0n),
      nearest: (mode, reverse) => controls.nearest?.(mode, reverse),
      setFocus: (guid) => client.setFocus(guid), cvar: (name) => cvars.get(name),
      interact: (guid) => controls.interact?.(guid),
      combatLog: client.combatLog, melee: client.melee, auras: client.auras, threat: client.threat, loot: client.loot, lootRolls: client.lootRolls, quests: client.quests, merchant: client.merchant, trade: client.trade, trainer: client.trainer, death: client.death, position: () => client.position,
      playerMoveFlags: () => client.playerMoveFlags?.() ?? 0,
      unitMoving: (guid) => {
        const object = client.world.objects.get(guid);
        if (!object) return false;
        const now = performance.now();
        return (object.path !== undefined && now < object.path.start + object.path.duration) || (ownMovement(object.moveFlags ?? 0) & 0x100d) !== 0;
      },
      positionOf: (guid) => {
        if (guid === client.world.player.guid) return client.position;
        const object = client.world.objects.get(guid);
        return object && (currentPosition(object, performance.now()) ?? object.position);
      },
      send: (opcode, payload) => client.session.send(opcode, payload), group: client.group, savedInstances: () => client.savedInstances, instances: client.instances, macros: client.macros, macroIcons: () => macroIcons, actionCounts: client.actionCounts, combo: () => client.combo, inventoryAlerts: () => client.inventoryAlerts, enchantExpiry: (item, slot) => client.enchantExpiry.get(item)?.[slot],
      summon: () => client.summon, petBar: client.petBar, vehicle: () => client.vehicle, vehicleSeat: () => client.vehicleSeat(), exitVehicle: () => client.exitVehicle(), switchSeat: (seat) => client.switchSeat(seat),
      vehicleIndicator: (id) => client.maps?.vehicleIndicator(id),
      transportOf: (guid) => client.world.objects.get(guid)?.transport?.guid, controlled: () => client.controlled, framerate: () => framerate, heldButtons: () => world.input.heldButtons, instanceName: (map, difficulty) => client.instanceName?.(map, difficulty),
      playerSpeed: () => controls.mover?.currentSpeed() ?? 0,
    });
      installMovementApi(runtime, { mover: () => controls.mover, camera: () => controls.view?.camera, cvar: (name) => cvars.get(name) });
      installRealmLogApi(runtime, { cvar: (name) => cvars.get(name), logs });
      // ReloadUI (Wow.exe 0x5222E0) only asks for it; the next frame (0x512500's idle pass) reloads.
      // Taint is not modelled here, so it is never refused as ADDON_ACTION_BLOCKED.
      runtime.setGlobalFunction("ReloadUI", () => { setTimeout(() => { reloadUi().catch(failed); }, 0); return 0; });
      // Last: what the native client has and this one does not yet raises a named error (ClientApi.ts).
      installMissingGlobals(runtime);
      installMissingMethods(runtime);
    }, async (ui) => {
      const entries = await fetch(`${gateway}/v1/${locale}/addons`).then(async (response) => {
        if (!response.ok) throw new Error(`gateway answered ${response.status} for the add-on list`);
        return await response.json() as AddOnEntry[];
      });
      // SavedVariables and AddOns.txt through the gateway's WTF folder (WTF_DIR); without it there is none.
      const wtfUrl = (path: string) => `${gateway}/v1/wtf?path=${encodeURIComponent(path)}`;
      addOns = await AddOns.fetch(ui.runtime, ui.loader, entries, readText, {
        locale,
        names: () => ({ account: accountDataOf(client.session).account ?? "", realm: cvars.get("realmName") ?? "", character: client.world.player.name ?? "" }),
        cvar: (name) => cvars.get(name),
        readWtf: async (path) => {
          const response = await fetch(wtfUrl(path));
          return response.ok ? await response.text() : undefined;
        },
        writeWtf: async (path, text) => {
          // The client writes these files at every logout; a gateway without WTF_DIR cannot keep them.
          const response = await fetch(`${wtfUrl(path)}${text === undefined ? "&delete=1" : ""}`, { method: "POST", body: text ?? "" });
          if (!response.ok) throw new Error(`the gateway answered ${response.status} for ${path} (is WTF_DIR set?)`);
        },
        // Add-ons load after FrameXML's Bindings.xml (made below), as in Wow.exe 0x52A980.
        loadBindings: (xml, file) => {
          if (!bindings) throw new Error(`${file} came before the key bindings were made`);
          bindings.load(xml, file);
        },
      });
      addOns.install();
      const shown = addOns;
      saveAddOns = () => shown.save().catch((error: unknown) => report("add-ons", "SavedVariables were not saved", error));
      // The binding commands and a new account's keys, both from the client.
      const [bindingsXml, defaultKeys] = await Promise.all([readText("Interface\\FrameXML\\Bindings.xml"), readText("WTF\\DefaultBindings.wtf")]);
      if (bindingsXml === undefined || defaultKeys === undefined) throw new Error("The client has no Bindings.xml or DefaultBindings.wtf");
      bindings = new Bindings(ui.runtime, bindingsXml, defaultKeys);
      bindings.setModifiers(() => inputState);
      bindings.install();
      // Protected actions are allowed out of combat only (SetRegenEnabled, Wow.exe 0x524600).
      ui.runtime.protectedActions.allowProtected = () => ((client.world.player.fields.get(UNIT_FIELDS.UNIT_FIELD_FLAGS) ?? 0) & 0x80000) === 0;
      // The account's and the character's keys (account data 2 and 3), once the character is in.
      bindings.attach(accountDataOf(client.session));
      // The account's and the character's CVars (account data 0 and 1).
      const scopes = await fetch(`${gateway}/v1/cvar-scopes`).then((response) => (response.ok ? response.json() as Promise<Record<string, number>> : {}), () => ({}));
      cvars.attachAccountData(accountDataOf(client.session), new Map(Object.entries(scopes)));
    });
    loading.progress = 0.6;
    world.input.bindings = (key, down) => bindings?.press(key, down) ?? false;
    // After every install: a placeholder still in place raises for an add-on's own calls (ClientApi.ts).
    guardPlaceholders(world.ui.runtime);
    addOns?.loadAtStart();
    // What the engine fires once the interface is loaded and the character is in the world: saved
    // settings, the chat colors and windows (applied by FloatingChatFrame_Update), login, the world.
    // Then what the server said meanwhile (the message of the day), and from now on as it comes.
    worldStart(world.ui.runtime);
    client.text = (name) => world.ui.runtime.globalString(name);
    await Promise.all([spellsReady, itemsReady]);
    loading.progress = 0.8;
    client.attach((event, ...args) => world.ui.runtime.fireEvent(event, ...args));
    // The starting chat channels, as the client joins them after loading.
    const zone = client.world.player.zone;
    if (!reload) client.channels.joinStarting(characters.zoneName(zone) ?? "", characters.isCity(zone));
    // The 3D world, drawn under the interface; the camera starts behind the character.
    // What spells show: kits, missiles and casting animations (from the client's SpellVisual tables).
    let spellTables: SpellVisualTables | undefined;
    void SpellVisualTables.load(readBytes).then((tables) => { spellTables = tables; }, (error: unknown) => report("world3d", "spell visual tables", error));
    /** Units playing an emote (SMSG_EMOTE): its animation, from when. */
    const emotes = new Map<bigint, { id: number; since: number; loop: boolean }>();
    const spellVisuals = new SpellVisuals({
      session: client.session, now: () => performance.now(),
      spell: (id) => client.spells.records.get(id),
      vision: () => (client.world.player.fields.get(UNIT_FIELDS.PLAYER_FIELD_BYTES2) ?? 0) >>> 24,
      want: (ids) => client.spells.want(ids),
      tables: () => spellTables,
      auras: () => client.auras.units(),
      // Dynamic objects: DYNAMICOBJECT_SPELLID is field 9 (OBJECT_END 6 + 3).
      areas: () => [...client.world.objects.values()].filter((object) => object.type === TYPE_ID.dynamicObject)
        .map((object) => ({ guid: object.guid, spellId: object.fields.get(9) ?? 0, position: object.position })),
      log: (message, error) => report("spell visuals", message, error),
    });
    const view = new WorldView({
      spellVisuals: () => { spellVisuals.update(); return spellVisuals; },
      ghost: () => client.death.state === "ghost",
      unitAlpha: (guid) => spellVisuals.alpha(guid),
      kitAnimation: (guid) => spellVisuals.animation(guid) ?? emotes.get(guid),
      emoteAnimation: (emote) => worldTables.emoteAnimation(emote),
      engaged: (guid) => client.melee.engaged(guid),
      // The seat a unit rides: its transport's vehicle record seat (the player's own from the boarding).
      seat: (object) => {
        const own = object.guid === client.world.player.guid ? client.vehicle : undefined;
        const ride = own ? { guid: own.guid, seat: own.seat, facing: own.offset.facing }
          : object.transport && { guid: object.transport.guid, seat: object.transport.seat, facing: object.transport.offset.facing };
        if (!ride) return undefined;
        const vehicleId = client.world.objects.get(ride.guid)?.vehicleId;
        const seatId = vehicleId === undefined ? undefined : worldTables.vehicle(vehicleId)?.seats[ride.seat];
        const row = seatId ? worldTables.vehicleSeat(seatId) : undefined;
        if (!row) return undefined;
        return {
          vehicle: ride.guid, attachment: row.attachment, offset: row.offset, yaw: row.yaw, pitch: row.pitch, roll: row.roll,
          passengerAttachment: row.passengerAttachment, facing: ride.facing, rideAnimation: (row.flags & 0x2) !== 0 ? row.rideAnimation : undefined,
        };
      },
      gl: world.renderer.gl, read: readBytes, mapDirectory: (id) => worldTables.mapDirectory(id),
      log: (message, error) => report("world3d", message, error),
      objects: () => {
        // The character itself, drawn where the mover has it, with its own fields and movement.
        const mover = controls.mover;
        if (!mover) return client.world.objects.values();
        self.position = { ...mover.position };
        self.moveFlags = mover.flags;
        self.movedAt = performance.now();
        return [...client.world.objects.values(), self];
      },
      itemDisplay: (entry) => client.itemCache.get(entry)?.displayId,
      // The quest giver's status as the client's marker models (benilla-wotlk quest_markers marker_model,
      // after 0xa34f5c / 0xadaca0); the low-level statuses only while trivial quests are tracked (not built: never).
      marker: (guid) => {
        const status = client.quests.statuses.get(guid);
        const files: Record<number, string> = { 1: "TalkToMeGrey", 5: "TalkToMeQuestion_Grey", 6: "TalkToMeQuestion_LTBlue", 7: "TalkToMeBlue", 8: "TalkToMe", 9: "TalkToMeQuestionMark", 10: "TalkToMeQuestionMark" };
        const file = status === undefined ? undefined : files[status];
        return file ? `Interface\\Buttons\\${file}.m2` : undefined;
      },
      itemLook: (entry) => {
        const record = client.items.records.get(entry);
        if (!record) { void client.items.want([entry]).catch((error: unknown) => report("items", "item records", error)); return undefined; }
        return { display: record.display, inventoryType: record.inventoryType, sheath: record.sheath };
      },
      halfMinutes: () => {
        const time = client.world.gameTime();
        return time && (time.hours * 60 + time.minutes) * 2;
      },
    });
    if (client.position) view.place(client.position, true);
    // Names above heads, drawn under the interface.
    const unitFacts = (guid: bigint) => {
      const object = guid === self.guid ? self : client.world.objects.get(guid);
      if (!object || (object.type !== TYPE_ID.unit && object.type !== TYPE_ID.player)) return undefined;
      const unit = guid === self.guid ? client.world.player : client.world.resolveUnit?.(guid);
      if (!unit) return undefined;
      const player = object.type === TYPE_ID.player;
      const toPlayer = guid === self.guid ? 5 : reaction(worldTables, object.fields.get(UNIT_FIELDS.UNIT_FIELD_FACTIONTEMPLATE) ?? 0, client.world.player.fields.get(UNIT_FIELDS.UNIT_FIELD_FACTIONTEMPLATE) ?? 0);
      const creature = player ? undefined : client.creatures.get(object.fields.get(3) ?? 0, guid);
      return { unit, object, player, toPlayer, creature };
    };
    // A right click attacks what the pointer shows as attackable: hostile or neutral, but not a neutral
    // creature with NPC flags (a vendor, a vehicle to board), which is interacted with (0x4f7a50's order).
    attacksOnInteract = (guid) => {
      const facts = unitFacts(guid);
      const toPlayer = facts?.toPlayer ?? 5;
      const npcFlags = facts?.object.fields.get(UNIT_FIELDS.UNIT_NPC_FLAGS) ?? 0;
      return toPlayer <= 4 && !(toPlayer >= 4 && !facts?.player && npcFlags !== 0);
    };
    worldCursorOf = (guid) => {
      const facts = unitFacts(guid);
      if (!facts || guid === self.guid) return undefined;
      const fields = facts.object.fields;
      const at = facts.object.position, me = client.position;
      const distance2 = at && me ? (at.x - me.x) ** 2 + (at.y - me.y) ** 2 + (at.z - me.z) ** 2 : Infinity;
      const toPlayer = facts.toPlayer ?? 5;
      const unitFlags = fields.get(UNIT_FIELDS.UNIT_FIELD_FLAGS) ?? 0;
      const float = (field: number) => new Float32Array(Uint32Array.of(fields.get(field) ?? 0).buffer)[0]!;
      const playerReach = new Float32Array(Uint32Array.of(self.fields.get(UNIT_FIELDS.UNIT_FIELD_COMBATREACH) ?? 0).buffer)[0]!;
      return worldCursor({
        npcFlags: fields.get(UNIT_FIELDS.UNIT_NPC_FLAGS) ?? 0, dynamicFlags: fields.get(UNIT_FIELDS.UNIT_DYNAMIC_FLAGS) ?? 0, unitFlags,
        combatReach: float(UNIT_FIELDS.UNIT_FIELD_COMBATREACH), dead: (fields.get(UNIT_FIELDS.UNIT_FIELD_HEALTH) ?? 0) === 0,
        friendly: toPlayer >= 4, attackable: toPlayer <= 4 && !(facts.player && toPlayer === 4) && (unitFlags & UNIT_FLAGS_NEVER_ATTACKABLE) === 0 && !(toPlayer >= 4 && !facts.player && (fields.get(UNIT_FIELDS.UNIT_NPC_FLAGS) ?? 0) !== 0),
        distance2, questStatus: client.quests.statuses.get(guid) ?? 0,
        icon: facts.player ? undefined : client.creatures.get(fields.get(3) ?? 0, guid)?.icon,
      }, playerReach, cvars.get("autoLootDefault") === "1");
    };
    // The minimap: tiles by md5translate.trs, the player's place and facing, the Minimap frame's zoom.
    let translate: Map<string, string> | undefined;
    void readText("Textures\\Minimap\\md5translate.trs").then((text) => { if (text) translate = parseTranslate(text); })
      .catch((error: unknown) => report("minimap", "md5translate.trs", error));
    world.ui.runtime.lua.getGlobal("Minimap");
    const minimapFrame = world.ui.runtime.objectAt(-1);
    world.ui.runtime.lua.pop(1);
    // The widget's zoom starts from the saved CVar (minimapZoom), as the client seeds it.
    (minimapFrame as { state?: Map<string, unknown> } | undefined)?.state?.set("minimap.zoom", Number(cvars.get("minimapZoom") ?? 3));
    world.renderer.minimap = () => {
      const directory = worldTables.mapDirectory(client.world.player.map);
      const at = controls.mover?.position;
      if (!translate || !directory || !at) return undefined;
      const files = translate;
      const zoom = Number((minimapFrame as { state?: Map<string, unknown> } | undefined)?.state?.get("minimap.zoom") ?? cvars.get("minimapZoom") ?? 3);
      // Quest givers' blips by their status.
      const blips: { x: number; y: number; cell: number }[] = [];
      for (const [guid, status] of client.quests.statuses) {
        const cell = questBlipCell(status);
        const where = cell === undefined ? undefined : client.world.objects.get(guid)?.position;
        if (cell !== undefined && where) blips.push({ x: where.x, y: where.y, cell });
      }
      // The group's dots (0x7f4390 / 0x7f3f40): the raid's others outside the player's subgroup, then
      // the party slots; a member in sight where its unit is, else where SMSG_PARTY_MEMBER_STATS put it
      // (online, not status 0x20, its zone on this map); the class the unit's, else the name query's.
      const groupBlips: { x: number; y: number; cell: number }[] = [];
      const group = client.group;
      const me = client.world.player.guid;
      const rows: [bigint, boolean][] = [
        ...group.raid.filter((member) => member.subgroup !== group.subgroup && member.guid !== me).slice(0, 40).map((member): [bigint, boolean] => [member.guid, true]),
        ...group.party.filter((guid) => guid !== 0n).map((guid): [bigint, boolean] => [guid, false]),
      ];
      for (const [guid, raid] of rows) {
        const object = client.world.objects.get(guid);
        let where: { x: number; y: number } | undefined = object?.position;
        if (!where) {
          const stats = group.stats.get(guid);
          const onMap = stats?.zone !== undefined && characters.areaMap(stats.zone) === client.world.player.map;
          if (stats?.position && onMap && ((stats.status ?? 0) & 0x1) && !((stats.status ?? 0) & 0x20)) where = stats.position;
        }
        const classId = object ? ((object.fields.get(UNIT_FIELDS.UNIT_FIELD_BYTES_0) ?? 0) >>> 8) & 0xff : client.chat.detailsOf(guid)?.classId ?? 0;
        const cell = groupBlipCell(classId, raid);
        if (where && cell !== undefined) groupBlips.push({ x: where.x, y: where.y, cell });
      }
      return { tile: (tx, ty) => files.get(`${directory}\\map${tx}_${ty}.blp`.toLowerCase()), x: at.x, y: at.y, facing: at.facing, zoom, blips, groupBlips };
    };
    // Floating combat text (FloatingText.ts): the damage numbers rise from the unit's name point.
    const floating = new FloatingTexts();
    client.damageShown = (guid, kind, text, color) => floating.spawn(guid, kind, text, color, performance.now());
    const floatingLabels = (width: number): WorldLabel[] => {
      const now = performance.now();
      floating.prune(now);
      const places = new Map<bigint, { x: number; y: number; z: number; top: number }>();
      for (const [object, at] of view.placedUnits()) places.set(object.guid, at);
      const out: WorldLabel[] = [];
      floating.texts.forEach((text, index) => {
        const at = places.get(text.guid);
        const state = floatingState(text.kind, now - text.start);
        if (!at || !state) return;
        const point = view.project([at.x, at.y, at.top + 0.25 - 1 / 3 + state.rise], width);
        if (!point) return;
        out.push({ key: `float:${index}:${text.start}`, text: text.text, x: point.x, y: point.y, height: state.size * 768, color: text.color, alpha: state.alpha, shadow: true });
      });
      return out;
    };
    // Names and floating text over units: gone while SetUIVisibility is off (0x745140 for each object;
    // that it covers the floating text is taken, not traced).
    world.renderer.worldLabels = () => (client.world.uiVisible ? [...floatingLabels(768 * canvas.width / canvas.height), ...unitLabelsNow()] : []);
    const unitLabelsNow = () => unitLabels({
      placed: () => view.placedUnits(),
      icon: (guid) => { const icon = client.group.iconOf(guid); return icon < 8 ? icon : undefined; },
      project: (point, width) => view.project(point, width),
      subject: (guid) => {
        // A unit with a plate shows no name over its head (the client's ShouldShowName).
        if (nameplates.shown.has(guid)) return undefined;
        const facts = unitFacts(guid);
        if (!facts) return undefined;
        return {
          name: facts.unit.name, subtitle: facts.creature?.title, self: guid === self.guid, player: facts.player,
          target: guid === client.world.target, cooperates: facts.player && (facts.toPlayer ?? 0) >= 5,
          creatureType: facts.creature?.type ?? 0, unitFlags: facts.object.fields.get(UNIT_FIELDS.UNIT_FIELD_FLAGS) ?? 0,
        };
      },
      color: (guid) => {
        const facts = unitFacts(guid);
        const pvp = (((facts?.object.fields.get(UNIT_FIELDS.UNIT_FIELD_BYTES_2) ?? 0) >>> 8) & 0x1) !== 0;
        return selectionColor(facts?.toPlayer, facts?.player ?? false, pvp);
      },
      cvar: (name) => cvars.get(name),
    }, 768 * canvas.width / canvas.height);
    world.world3d = view;
    world.renderer.portrait = (guid) => view.portrait(guid);
    controls.view = view;
    // Tab and the other TargetNearest* functions (src/world/TabTarget.ts): the candidates are the units
    // drawn last frame (the client's "model in the scene, not culled"), with the mode's filter.
    // InteractUnit: what a right click on the unit in the world does.
    controls.interact = (guid) => client.interact(guid, attacksOnInteract(guid));
    const tab = new TabTargeting();
    const passesNearest = (guid: bigint, mode: number): boolean => {
      const facts = unitFacts(guid);
      if (!facts || guid === self.guid) return false;
      const fields = facts.object.fields;
      const health = fields.get(UNIT_FIELDS.UNIT_FIELD_HEALTH) ?? 0;
      if (mode === 0) return true;
      if ((mode === 2 || mode === 4) && !facts.player) return false;
      if (mode === 1 || mode === 2) {
        // 0x518e40 mode 1: CanAttack, not dead, no UNIT_DYNFLAG_DEAD, not lying dead (stand state 7).
        const reactionToPlayer = facts.toPlayer ?? 5;
        const canAttack = reactionToPlayer <= 4 && !(facts.player && reactionToPlayer === 4)
          && ((fields.get(UNIT_FIELDS.UNIT_FIELD_FLAGS) ?? 0) & UNIT_FLAGS_NEVER_ATTACKABLE) === 0;
        return canAttack && health > 0 && ((fields.get(UNIT_FIELDS.UNIT_DYNAMIC_FLAGS) ?? 0) & 0x20) === 0
          && ((fields.get(UNIT_FIELDS.UNIT_FIELD_BYTES_1) ?? 0) & 0xff) !== 7;
      }
      // Modes 3 and 4: CanAssist and alive; 5 and 6 (party, raid) have no group yet.
      if (mode === 3 || mode === 4) return (facts.toPlayer ?? 0) >= 5 && health > 0;
      return false;
    };
    controls.nearest = (mode, reverse) => {
      const target = tab.press({
        now: performance.now(), mode, reverse, current: client.world.target,
        passes: (guid) => passesNearest(guid, mode),
        collect: () => {
          const at = controls.mover?.position;
          if (!at) return undefined;
          const units = [];
          for (const [object, placed] of view.placedUnits()) {
            if (!passesNearest(object.guid, mode)) continue;
            const type = unitFacts(object.guid)?.creature?.type ?? 0;
            if (worldTables.creatureTypeFlags(type) & 1) continue;
            units.push({ guid: object.guid, x: placed.x, y: placed.y, z: placed.z });
          }
          return { mover: { x: at.x, y: at.y, z: at.z, facing: at.facing }, units };
        },
      });
      if (target !== undefined && target !== client.world.target) client.select(target);
    };
    const start = client.position ?? { map: 0, x: 0, y: 0, z: 0, facing: 0 };
    const mover = new Mover({
      get guid() { return client.moving ?? client.world.player.guid; }, send: (opcode, payload) => client.session.send(opcode, payload),
      ground: (x, y, z) => view.groundAt(x, y, z), blocked: (from, to) => view.blocked(from, to), now: () => performance.now(),
    }, start);
    controls.mover = mover;
    world.mover = mover;
    client.playerMoveFlags = () => mover.flags;
    client.speedForced = (kind, speed, counter, ack) => mover.forceSpeed(kind, speed, counter, ack);
    client.knockedBack = (cos, sin, xySpeed, zspeed, counter) => mover.knockBack(cos, sin, xySpeed, zspeed, counter, OPCODES.CMSG_MOVE_KNOCK_BACK_ACK);
    client.rooted = (on, counter) => mover.root(on, counter, on ? OPCODES.CMSG_FORCE_MOVE_ROOT_ACK : OPCODES.CMSG_FORCE_MOVE_UNROOT_ACK);
    client.moveState = (flag, on, counter, ack) => mover.setState(flag, on, counter, ack);
    client.collisionHeight = (height, counter) => mover.setCollisionHeight(height, counter, OPCODES.CMSG_MOVE_SET_COLLISION_HGT_ACK);
    // SMSG_EMOTE (Wow.exe 0x73ab90): the emote's animation (Emotes.dbc field 2, below 0x1fa) plays
    // once, unless the unit is dead or moving (the kneel and sit animations 0xc0 and 200 even then).
    client.emoted = (guid, emote) => {
      const animation = worldTables.emoteAnimation(emote);
      if (animation === undefined || animation <= 0 || animation >= 0x1fa) return;
      const object = guid === self.guid ? self : client.world.objects.get(guid);
      if (!object || (object.fields.get(UNIT_FIELDS.UNIT_FIELD_HEALTH) ?? 1) === 0) return;
      const moving = object.path !== undefined && performance.now() < object.path.start + object.path.duration;
      if (moving && animation !== 0xc0 && animation !== 200) return;
      emotes.set(guid, { id: animation, since: performance.now(), loop: false });
    };
    // Area triggers (instance portals, inns, places to explore): checked every 100 ms as the client does.
    let areaTriggers: AreaTriggers | undefined;
    void readBytes("DBFilesClient\\AreaTrigger.dbc").then((bytes) => {
      if (!bytes) throw new Error("The client has no DBFilesClient\\AreaTrigger.dbc");
      areaTriggers = AreaTriggers.fromDbc(new Dbc(bytes, "AreaTrigger.dbc"));
    }).catch((error: unknown) => report("world", "area triggers", error));
    const triggerTimer = setInterval(() => {
      const at = mover.position;
      const entered = areaTriggers?.step(at.map, at.x, at.y, at.z);
      if (entered === undefined) return;
      mover.heartbeat();
      client.session.send(OPCODES.CMSG_AREATRIGGER, new PacketWriter().u32(entered).toUint8Array());
    }, 100);
    placementsSeen = client.placements;
    // The mouse on the world: left drag turns the camera, right drag turns it and the character.
    const LOOK_SPEED = 0.006 * Number(cvars.get("mouseSpeed") ?? 1);
    const mouseover = new Mouseover({
      world: client.world, runtime: world.ui.runtime,
      emit: (event) => world.ui.runtime.fireEvent(event),
      log: (message, error) => report("mouseover", message, error),
    });
    client.forgotten = (guid) => { mouseover.forget(guid); spellVisuals.forget(guid); };
    // Nameplates (the V keys), after the client's plate frames.
    const nameplates = new Nameplates({
      runtime: world.ui.runtime, cvar: (name) => cvars.get(name), playerLevel: () => client.world.player.level ?? 1, greyLevel,
      target: () => client.world.target,
      uiVisible: () => client.world.uiVisible,
      hover: (guid) => mouseover.set(guid),
      click: (guid, button) => {
        if (button === "RightButton") client.interact(guid, attacksOnInteract(guid));
        else client.select(guid);
      },
    });
    afterWorldRender = () => {
      const me = mover.position;
      const screenWidth = 768 * canvas.width / canvas.height;
      const units = [];
      for (const [object, placed] of view.placedUnits()) {
        if (object.guid === self.guid || (object.type !== TYPE_ID.unit && object.type !== TYPE_ID.player)) continue;
        const facts = unitFacts(object.guid);
        if (!facts) continue;
        const reactionToMe = facts.toPlayer ?? 4;
        const health = object.fields.get(UNIT_FIELDS.UNIT_FIELD_HEALTH) ?? 0;
        const at = view.project([placed.x, placed.y, placed.top + 2 / 3], screenWidth);
        const onScreen = at !== undefined && at.x >= 0 && at.x <= screenWidth && at.y >= 0 && at.y <= 768;
        units.push({
          guid: object.guid, name: facts.unit.name ?? "", level: facts.unit.level, health, maxHealth: object.fields.get(UNIT_FIELDS.UNIT_FIELD_MAXHEALTH) ?? 0,
          reaction: reactionToMe, isPlayer: facts.player, cooperates: facts.player && reactionToMe >= 5,
          attackable: reactionToMe <= 4 && !(facts.player && reactionToMe === 4), creatureType: facts.creature?.type ?? 0,
          dead: health === 0, boss: isBossCreature(facts.creature), screen: onScreen ? at : undefined,
          cast: (() => {
            const channel = client.casting.channelOf(object.guid);
            const cast = channel ?? client.casting.castOf(object.guid);
            const record = cast && client.spells.records.get(cast.spellId);
            return cast && { spellId: cast.spellId, start: cast.start, end: cast.end, icon: record?.icon || undefined, tradeSkill: ((record?.attributes ?? 0) & 0x20) !== 0, channel: channel !== undefined };
          })(),
          distance: Math.hypot(placed.x - me.x, placed.y - me.y, placed.z - me.z),
        });
      }
      try {
        nameplates.update(units, { width: canvas.width, height: canvas.height }, 768 / canvas.height);
      } catch (error) {
        report("nameplates", "update", error);
      }
    };
    client.swung = (attacker) => view.swing(attacker);
    client.mouseoverNamed = () => mouseover.refresh();
    world.input.world = {
      look: (dx, dy, buttons) => {
        view.camera.turn(-dx * LOOK_SPEED, dy * LOOK_SPEED);
        if (buttons.has("RightButton")) mover.face(view.camera.yaw);
      },
      press: (button, down, looking) => {
        if (down && button === "RightButton") mover.face(view.camera.yaw);
        // Both buttons held: run forward (Mover.mouseRun), facing the camera as the right button does.
        mover.mouseRun(looking.has("LeftButton") && looking.has("RightButton"));
      },
      // A left click on a unit selects it; on nothing it clears the target (not yet compared with the
      // native client). A right click interacts: loots a corpse, selects and attacks an enemy.
      click: (button, x, y, width) => {
        // While a spell is aimed (Spells.targeting): a left click gives it the ground spot under the
        // pointer, or the unit for a spell that wants one; a right click lets it go.
        const aimed = client.spells.targeting;
        if (aimed) {
          if (button === "RightButton") { client.spells.stopTargeting(); return; }
          if ((aimed.mask & 0x40) !== 0) {
            const point = view.groundPoint(x, y, width);
            if (point) client.spells.castAt(point);
          } else {
            const target = view.pick(x, y, width, undefined);
            if (target !== undefined) client.spells.castOnUnit(target);
          }
          return;
        }
        // A right click also takes a game object the player can use (a chest: GameObjects.rightClick).
        const guid = view.pick(x, y, width, client.world.player.guid, button === "RightButton" ? (each) => client.gameObjects.canUse(each) : undefined);
        if (button === "LeftButton") client.select(guid);
        else if (button === "RightButton" && guid !== undefined) client.interact(guid, attacksOnInteract(guid));
      },
      hover: (at) => mouseover.set(at ? view.pick(at.x, at.y, at.screenWidth, client.world.player.guid) : undefined),
      wheel: (notches) => {
        const max = Math.min(50, Number(cvars.get("cameraDistanceMax") ?? 15) * Number(cvars.get("cameraDistanceMaxFactor") ?? 1));
        view.camera.distance = Math.min(max, Math.max(0, view.camera.distance - notches));
      },
    };
    view.camera.distance = Number(cvars.get("cameraDistance") ?? 5.55) || 5.55;
    const disposeWorld = world.dispose;
    world.dispose = () => { afterWorldRender = undefined; clearInterval(triggerTimer); spellVisuals.dispose(); loading.dispose(); view.dispose(); disposeWorld(); };
    current = world;
    performance.mark("world-ready");
    // Every quest giver in view, as the client asks once it is in the world.
    if (!reload) client.quests.queryStatuses();
    performance.measure("world interface", "world-confirmed", "world-ready");
    status.hidden = true;
    // The cover goes once the ground under the character has loaded (or after 20 s); a map change
    // raises it again until the new place's ground is there.
    const uncover = () => {
      const since = performance.now();
      const check = () => {
        if (!loading.visible) return;
        const at = mover.position;
        if (view.groundAt(at.x, at.y, at.z + 2) !== undefined || performance.now() - since > 20_000) { loading.progress = 1; loading.hide(); }
        else setTimeout(check, 100);
      };
      check();
    };
    uncover();
    client.transferring = (map) => { void loading.show(map, false).catch((error: unknown) => report("world", "loading screen", error)); };
    client.arrived = uncover;
    Object.assign(window, { wotlk: { ui: world.ui, renderer: world.renderer, layout: world.layout, cvars, client, agent: automation, view, mover, spellVisuals } });
  };

  // ------------------------------------------------------------------ the glue screens
  let glueRuntime: UiRuntime | undefined;
  /** What the session said while no glue screen ran (leaving the world); GlueXML gets it once it runs. */
  const heldEvents: [string, (string | number | undefined)[]][] = [];
  const failed = (error: unknown) => {
    console.error(error);
    show(`Could not start: ${error instanceof Error ? error.message : String(error)}`);
  };
  const session = new GlueSession({
    locale, cvars, tables: await tables,
    connect: (route) => WebSocketByteStream.connect(`${gateway.replace(/^http/, "ws")}${route}`),
    text: (name) => glueRuntime?.globalString(name),
    fire: (event, ...args) => {
      if (glueRuntime) glueRuntime.fireEvent(event, ...args);
      else heldEvents.push([event, args]);
    },
    log: (message, error) => report("session", message, error),
    enterWorld: (client) => { enterWorld(client).catch(failed); },
    // In the world a lost connection ends at the login screen, where GlueXML says so (DISCONNECTED_FROM_SERVER).
    connectionLost: () => { if (worldClient) setTimeout(() => leaveWorld("login").catch(failed), 0); },
  });
  /** Runs GlueXML on a screen, as the engine starts it (FRAMES_LOADED, SET_GLUE_SCREEN). */
  const startGlue = async (glueScreen: "login" | "charselect") => {
    const characterTables = await tables;
    const glue = await mount("glue", "Interface\\GlueXML\\GlueXML.toc", (runtime) => {
      glueRuntime = runtime;
      installGlueApi(runtime, { locale, cvars, input: inputState, session, screen, videoCaps: () => videoCaps(canvas), creationTables: () => creationTables, characterTables });
    });
    glue.ui.runtime.fireEvent("FRAMES_LOADED");
    glue.ui.runtime.fireEvent("SET_GLUE_SCREEN", glueScreen);
    current = glue;
    status.hidden = true;
    for (const [event, args] of heldEvents.splice(0)) glue.ui.runtime.fireEvent(event, ...args);
    // For checks from the browser console.
    Object.assign(window, { wotlk: { ui: glue.ui, renderer: glue.renderer, layout: glue.layout, scene: glue.scene, cvars, session, agent: automation } });
    return glue;
  };
  /**
   * Out of the world: FrameXML goes, GlueXML runs again. After a logout on character select (the world
   * connection stays and CharacterSelect asks for the list again); after leaving the game or losing
   * the connection on the login screen.
   */
  /**
   * CGGameUI::Shutdown (Wow.exe 0x528F00): LeaveWorld fires PLAYER_LEAVING_WORLD, then PLAYER_LOGOUT,
   * and the SavedVariables are written after both, while the world's Lua still runs (UnloadAddOns).
   */
  const shutdownWorldUi = async () => {
    const shown = current?.screen === "world" ? current : undefined;
    shown?.ui.runtime.fireEvent("PLAYER_LEAVING_WORLD");
    shown?.ui.runtime.fireEvent("PLAYER_LOGOUT");
    const save = saveAddOns;
    saveAddOns = undefined;
    await save?.();
  };
  let reloading = false;
  /**
   * The reload (Wow.exe 0x512500 when the request is set): a pending logout is cancelled, the world
   * interface shuts down (above) and FrameXML with the add-ons loads again (InitializeFrameXML); the
   * character stays in the world. What the server says meanwhile waits for the new interface.
   */
  const reloadUi = async () => {
    const client = worldClient;
    const shown = current;
    if (!client || shown?.screen !== "world" || reloading) return;
    reloading = true;
    try {
      client.logout.abortPending();
      await shutdownWorldUi();
      client.detach();
      current = undefined;
      shown.dispose();
      await enterWorld(client, true);
    } finally {
      reloading = false;
    }
  };
  const leaveWorld = async (glueScreen: "login" | "charselect") => {
    await shutdownWorldUi();
    const client = worldClient;
    worldClient = undefined;
    client?.close();
    if (glueScreen === "login") session.disconnect();
    show("Loading…");
    const world = current;
    current = undefined;
    world?.dispose();
    await startGlue(glueScreen);
  };
  // Called from inside the interface's Lua (ForceQuit from a button) or a packet handler: the world's
  // Lua state may only go once that call has returned.
  leaveWorldHook = (quit) => {
    // Taken now: the QUIT dialog's OnHide calls CancelLogout after Exit Now, which clears afterQuit.
    const next = quit ? afterQuit : undefined;
    afterQuit = undefined;
    setTimeout(() => {
      if (next) next();
      else leaveWorld(quit ? "login" : "charselect").catch(failed);
    }, 0);
  };
  const glue = await startGlue("login");
  // SPEC-M1 5: the login screen interactive within 3 s of the page load (time origin).
  if (!performance.getEntriesByName("login-ready").length) {
    performance.mark("login-ready");
    performance.measure("login screen", { start: 0, end: "login-ready" });
  }
  document.documentElement.lang = locale === "deDE" ? "de" : "en";
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("autologin")) void autoLogin(glue.ui.runtime);

  let stopped = false;
  let last = performance.now();
  const frame = (now: number) => {
    if (stopped) return;
    const elapsed = Math.min(0.25, (now - last) / 1000);
    if (now > last) framerate = framerate === 0 ? 1000 / (now - last) : framerate * 0.9 + (1000 / (now - last)) * 0.1;
    last = now;
    const shown = current;
    if (shown) {
      const draw = drawPace.due(now);
      // An item on the cursor is drawn as the cursor; the system pointer hides meanwhile.
      // So is a spell or an action bar item (its icon, 0x6165b0 / 0x616720).
      const held = worldClient?.cursor.held;
      const action = worldClient?.cursor.action;
      const heldEntry = held?.item.entry ?? (action?.type === 0x80 ? action.id : undefined);
      const heldIcon = heldEntry !== undefined ? worldClient?.items.records.get(heldEntry)?.icon || "Interface\\Icons\\INV_Misc_QuestionMark"
        : action?.type === 0 ? worldClient?.spells.records.get(action.id)?.icon || undefined : undefined;
      shown.renderer.cursor = heldIcon ? { icon: heldIcon, x: inputState.cursorX, y: inputState.cursorY } : undefined;
      // Over the world the engine picks the pointer for the unit under it (WorldCursor.ts).
      let pointer = shown.ui.runtime.cursorFile;
      // An aimed spell shows the cast pointer (CAST_CURSOR, id 2).
      if (!pointer && worldClient?.spells.targeting) pointer = cursorFileById(2);
      const overWorld = !shown.input.hover || shown.input.hover.name === "WorldFrame";
      const mouseover = overWorld && shown.screen === "world" ? worldClient?.world.mouseover : undefined;
      if (!pointer && mouseover !== undefined) {
        const id = worldCursorOf?.(mouseover);
        if (id !== undefined) pointer = typeof id === "string" ? id : cursorFileById(id);
      }
      canvas.style.cursor = heldIcon ? "none" : cursors.css(pointer ?? DEFAULT_CURSOR);
      const work = performance.now();
      let moved = 0;
      shown.input.now = now;
      shown.ui.runtime.update(elapsed);
      shown.input.sync();
      const afterLua = performance.now();
      const view = shown.world3d;
      const mover = shown.mover;
      if (view && mover && worldClient) {
        // A placement by the server (teleport, new map) starts local movement again from there.
        if (worldClient.placements !== placementsSeen && worldClient.position) {
          placementsSeen = worldClient.placements;
          mover.placed(worldClient.position);
          view.place(worldClient.position, true);
        }
        // Driving a vehicle (SMSG_CLIENT_CONTROL_UPDATE): the mover takes over the vehicle's place and run
        // speed when the control passes, and moves it; the character rides on it as a passenger.
        const driven = worldClient.moving !== undefined ? worldClient.world.objects.get(worldClient.moving) : undefined;
        if (worldClient.moving !== drivenSeen) {
          drivenSeen = worldClient.moving;
          const place = driven?.position;
          if (place) {
            mover.placed({ map: worldClient.world.player.map, ...(currentPosition(driven, performance.now()) ?? place), facing: place.facing });
            if (driven.runSpeed) mover.speeds = { ...mover.speeds, run: driven.runSpeed };
          } else if (worldClient.position) {
            mover.speeds = { ...mover.speeds, run: 7 };
          }
        }
        const facing = mover.position.facing;
        mover.update(elapsed);
        if (driven) {
          driven.position = { x: mover.position.x, y: mover.position.y, z: mover.position.z, facing: mover.position.facing };
          driven.path = undefined;
        }
        // A passenger rides its vehicle: at the vehicle's place plus its seat offset, turned with it.
        const ride = worldClient.vehicle;
        const vehicle = ride ? worldClient.world.objects.get(ride.guid) : undefined;
        if (ride && vehicle?.position && !driven) {
          const at = currentPosition(vehicle, performance.now()) ?? vehicle.position;
          const turn = vehicle.position.facing;
          const [c, s] = [Math.cos(turn), Math.sin(turn)];
          mover.placed({ ...mover.position, x: at.x + ride.offset.x * c - ride.offset.y * s, y: at.y + ride.offset.x * s + ride.offset.y * c,
            z: at.z + ride.offset.z, facing: turn + ride.offset.facing });
        }
        moved = performance.now();
        // The camera stays behind as the character turns with the keys.
        view.camera.yaw += mover.position.facing - facing;
        worldClient.position = { ...mover.position };
        worldClient.death.tick();
        worldClient.frame();
        view.place(mover.position);
        if (draw) {
          view.render(canvas.width, canvas.height);
          afterWorldRender?.();
        }
      } else if (view && draw) view.render(canvas.width, canvas.height);
      // The glue screens' shown Model frames, under the interface.
      if (shown.scene && draw) shown.scene.render(modelFrames(shown), canvas.width, canvas.height);
      const afterWorld = performance.now();
      if (draw) shown.renderer.render(canvas.width, canvas.height, shown.input, !view && !shown.scene);
      const end = performance.now();
      automation?.frameTime(end - work, { lua: afterLua - work, mover: moved ? moved - afterLua : 0, world: afterWorld - (moved || afterLua), interface: end - afterWorld });
      if (draw) {
        automation?.afterRender();
        drawPace.done();
      }
    }
    showLocaleSwitch(locale, shown);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  active = {
    locale,
    view: () => current,
    client: () => (current?.screen === "world" ? worldClient : undefined),
    quit: (then) => {
      const shown = current;
      if (!worldClient || shown?.screen !== "world") return false;
      afterQuit = then;
      // The client's Exit Game: its countdown dialog, "Exit now" and Cancel.
      try { shown.ui.runtime.lua.run("Quit()", "=language switch"); } catch (error) { shown.ui.runtime.report(String(error)); }
      return true;
    },
    accountName: () => cvars.get("accountName"),
    dispose: () => {
      stopped = true;
      const client = worldClient;
      worldClient = undefined;
      client?.close();
      session.disconnect();
      const shown = current;
      current = undefined;
      glueRuntime = undefined;
      shown?.dispose();
      fonts.dispose();
    },
  };
}

// ------------------------------------------------------------------ the page around the client
const canvas = document.getElementById("screen") as HTMLCanvasElement;
const resize = () => {
  canvas.width = Math.round(window.innerWidth * devicePixelRatio);
  canvas.height = Math.round(window.innerHeight * devicePixelRatio);
};
resize();
window.addEventListener("resize", resize);

/** The chat and combat log switches: the client's, so they outlive one interface (ReloadUI). */
const logs: LogSwitches = { chat: false, combat: false };
/** Frames drawn per second, smoothed (GetFramerate). */
let framerate = 0;
let active: Running | undefined;
let switching = false;

// Development: the automation interface (window.wotlk.agent, tools/agent.ts through the gateway).
const drawPace = new DrawPace(import.meta.env.DEV ? location.search : "");
const automation = import.meta.env.DEV
  ? new Automation({
    drawPace,
    canvas, locale: () => active?.locale ?? "", view: () => active?.view(), client: () => active?.client(),
    switchLocale: (next) => switchLocale(next),
  })
  : undefined;
function report(source: string, message: string, error?: unknown): void {
  console.error(`[${source}] ${message}`, ...(error === undefined ? [] : [error]));
  automation?.error(source, error === undefined ? message : `${message}: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
}
// The page logged in with ?autologin=2 (or 3) answers the agent as page 2 (node tools/agent.ts --page 2 …).
if (automation && gateway) linkAgent(gateway, automation, testPage(location.search));

/**
 * The language switch (SPEC-M1 4.3): like /reload in the other language. On the glue screens at
 * once; in the world once the character has left the game through the client's Exit Game dialog.
 * Everything of the old locale is disposed; the new one starts at the login screen with the account
 * name kept.
 */
function switchLocale(next: ClientLocale): void {
  const running = active;
  if (!running || running.locale === next || switching) return;
  const rebuild = () => {
    switching = true;
    remember(next);
    show("Loading…");
    const accountName = running.accountName();
    running.dispose();
    active = undefined;
    boot(next, { accountName }).catch((error: unknown) => {
      console.error(error);
      show(`Could not start: ${error instanceof Error ? error.message : String(error)}`);
    }).finally(() => { switching = false; });
  };
  if (!running.quit(rebuild)) rebuild();
}

/** The chosen locale for the next start: stored, and in the address (other parameters kept). */
function remember(next: ClientLocale): void {
  try { localStorage.setItem(LOCALE_KEY, next); } catch { /* the address still has it */ }
  const params = new URLSearchParams(location.search);
  params.set("locale", next);
  history.replaceState(null, "", `?${params.toString()}`);
}

// The switch's buttons: on the glue screens, and in the world while the game menu is open.
const localeSwitch = document.getElementById("locale-switch")!;
for (const button of localeSwitch.querySelectorAll<HTMLButtonElement>("button[data-locale]")) {
  button.addEventListener("click", () => {
    const next = button.dataset["locale"];
    if (isClientLocale(next)) switchLocale(next);
  });
}
const gameMenus = new WeakMap<Mounted, Frame | undefined>();
function showLocaleSwitch(locale: ClientLocale, shown: Mounted | undefined): void {
  let visible = false;
  if (shown?.screen === "glue") visible = true;
  else if (shown?.screen === "world") {
    if (!gameMenus.has(shown)) gameMenus.set(shown, shown.ui.runtime.frames.find((frame) => frame.name === "GameMenuFrame"));
    visible = gameMenus.get(shown)?.isVisible() ?? false;
  }
  for (const button of localeSwitch.querySelectorAll<HTMLButtonElement>("button[data-locale]")) {
    const isCurrent = button.dataset["locale"] === locale;
    if (button.disabled !== isCurrent) {
      button.disabled = isCurrent;
      button.setAttribute("aria-pressed", String(isCurrent));
    }
  }
  if (localeSwitch.hidden === visible) localeSwitch.hidden = !visible;
}

/**
 * Development only (`?autologin`, with the gateway started with --test-login): logs the local test
 * account in through the client's own login screen, as if typed, so checks need no one at the keyboard.
 * AccountLogin_Login clears the password box itself.
 */
async function autoLogin(runtime: UiRuntime): Promise<void> {
  // ?autologin=2, =3: the second and third test account (further pages, to group with the first).
  const slot = testPage(location.search);
  const response = await fetch(`${gateway}/v1/dev/test-login?slot=${slot}`);
  if (!response.ok) {
    console.warn(`[autologin] the gateway has no test login (${response.status}); start it with --test-login`);
    return;
  }
  const { account, password } = await response.json() as { account: string; password: string };
  const { lua } = runtime;
  lua.pushString(account);
  lua.setGlobal("AUTOLOGIN_ACCOUNT");
  lua.pushString(password);
  lua.setGlobal("AUTOLOGIN_PASSWORD");
  try {
    lua.run(`AccountLoginAccountEdit:SetText(AUTOLOGIN_ACCOUNT); AccountLoginPasswordEdit:SetText(AUTOLOGIN_PASSWORD)
      AUTOLOGIN_ACCOUNT, AUTOLOGIN_PASSWORD = nil, nil
      AccountLogin_Login()`, "=autologin");
  } catch (error) {
    runtime.report(String(error));
  }
}

const locale = chosenLocale();
if (locale) {
  boot(locale).catch((error: unknown) => {
    console.error(error);
    show(`Could not start: ${error instanceof Error ? error.message : String(error)}`);
  });
} else chooseLocale();

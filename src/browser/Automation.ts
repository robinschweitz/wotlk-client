// Development: the page's automation interface, for checks by scripts and AI agents without
// screenshots and pixel coordinates. `window.wotlk.agent.run(command, args)` in the page, or from a
// terminal through the gateway (`node tools/agent.ts <command>`, src/browser/AgentLink.ts).
//
// Clicks, keys and typing go through the real input path (pointer and keyboard events on the page,
// the hidden text field), so they behave as a user's would. Every answer is plain JSON.
//
// Commands (args in braces):
//   state                         screen, locale, player, cast, focus, held item, open windows, log positions
//   lua {code}                    Lua in the interface's state (expression or statements); values and prints
//   frames {match, hidden, all}   visible frames: name, type, rect (screen units), text
//   texts                         every visible text with its rect
//   click {target, button, force} a frame by name or visible text; refuses when another frame covers it
//   hover {target}                moves the pointer onto it (tooltips)
//   key {key, hold}               a key by the client's name: ENTER, ESCAPE, B, SHIFT-B, F1, SPACE, UP …;
//                                 hold: ms between down and up (walking)
//   type {text}                   into the focused edit box
//   errors|events|packets {since, match}   the logs since a position (each answer says the last one)
//   screenshot {frame, region, scale}  the canvas as PNG (data URL), cropped to a frame (name or text,
//                                 with a margin) or a region in screen units
//   wait {lua | event, timeoutMs} until the Lua is true or the event fires
//   gaps {limit, match}           engine functions and methods the interface calls that are missing;
//                                 match: only those called in files whose path contains it (regex)
//   perf {since}                  the measured times (login screen, world interface) and the long
//                                 tasks (over 50 ms) since a time in ms, with the frame times
//   camera {yaw, pitch, distance, at, face}  the 3D camera (radians, yards); face: the character turns
//                                 to the camera's direction (a right-button press); at: look towards the nearest
//                                 object with this entry (or GUID in hex)
//   click-unit {target, button}  clicks a unit in the 3D world (entry or GUID in hex) where it is on the screen
//   hover-unit {target}          moves the pointer onto a unit in the 3D world (the mouseover and its tooltip)
//   walk-to {target | x, y, within} walks there round walls (a path through the loaded world), with the
//                                 client's own MoveForwardStart/Stop; stops `within` yards of it (default 2)
//   objects {limit}               units, players and game objects nearby: type, entry, display id, position
//   locale {locale}               the language switch (enGB, deDE), as the page's buttons do it
//   reload {search}               loads the page again (with this query, e.g. "?locale=enGB&autologin")

import { needsPicture, type DrawPace } from "./DrawPace.ts";
import { findPath } from "../world3d/PathFinder.ts";
import { apiGaps } from "../client/ApiGaps.ts";
import { findTarget, frames, runLua, texts, type Box, type FrameQuery } from "../client/Inspect.ts";
import { opcodeName } from "../net/OpcodeNames.ts";
import { currentPosition } from "../world/ObjectMovement.ts";
import type { WorldSession } from "../net/WorldSession.ts";
import type { Input } from "../render/Input.ts";
import type { UiRenderer } from "../render/UiRenderer.ts";
import type { Layout } from "../ui/Layout.ts";
import { Frame, UiObject } from "../ui/objects.ts";
import type { ScriptArg, UiRuntime } from "../ui/UiRuntime.ts";
import type { WorldClient } from "../world/WorldClient.ts";

export interface AutomationView {
  readonly screen: "glue" | "world";
  readonly ui: { readonly runtime: UiRuntime; readonly loader: { sources(): ReadonlyMap<string, string> } };
  readonly layout: Layout;
  readonly renderer: UiRenderer;
  readonly input: Input;
  readonly world3d?: {
    stats(): unknown; camera: { yaw: number; pitch: number; distance: number }; project(point: readonly number[], screenWidth: number): { x: number; y: number } | undefined;
    groundAt(x: number, y: number, z: number): number | undefined; blocked(from: readonly number[], to: readonly number[]): number | undefined;
    placedUnits(): ReadonlyMap<unknown, { z: number; top: number }>;
    /** The object under a screen point (WorldView.pick); a game object only where `usable` takes it. */
    pick?(x: number, y: number, screenWidth: number, skip: bigint | undefined, usable?: (guid: bigint) => boolean): bigint | undefined;
  } | undefined;
  readonly mover?: { readonly position: { x: number; y: number; z: number }; face(facing: number): void } | undefined;
}

/**
 * Where a click on a unit or object reaches it as a player's would: its middle on the screen when no frame
 * holds the mouse there, else the visible point of it nearest the middle that no frame covers (a press on
 * a frame never reaches the world, Input.#down). `free(x, y)`: no frame (or the WorldFrame) is there;
 * `hits(x, y)`: the world pick there is the object. Screen points are interface units (768 high).
 */
export function reachablePoint(middle: { x: number; y: number }, width: number, free: (x: number, y: number) => boolean,
  hits: (x: number, y: number) => boolean, step = 32, limit = 120): { x: number; y: number } | undefined {
  if (free(middle.x, middle.y)) return middle;
  // Nearest first, and stop at the first: a world pick tests the models' triangles, and a few hundred
  // of them over a large chest held the page past its answer time (Forge live run c9cd0f4a2145).
  const points: { x: number; y: number; d: number }[] = [];
  for (let y = step / 2; y < 768; y += step) {
    for (let x = step / 2; x < width; x += step) points.push({ x, y, d: Math.hypot(x - middle.x, y - middle.y) });
  }
  points.sort((a, b) => a.d - b.d);
  let picks = 0;
  for (const point of points) {
    if (!free(point.x, point.y)) continue;
    if (hits(point.x, point.y)) return { x: point.x, y: point.y };
    if (++picks >= limit) break;
  }
  return undefined;
}

interface Entry { seq: number; t: number }

/** A bounded log; entries are numbered so a reader can ask for what came after the last it saw. */
class Log<T extends object> {
  readonly #entries: (T & Entry)[] = [];
  #seq = 0;
  readonly limit: number;
  constructor(limit: number) { this.limit = limit; }
  push(entry: T): void {
    this.#entries.push({ ...entry, seq: ++this.#seq, t: Math.round(performance.now()) });
    if (this.#entries.length > this.limit) this.#entries.shift();
  }
  get last(): number { return this.#seq; }
  since(seq = 0, match?: string, limit = 200): { last: number; entries: (T & Entry)[] } {
    const wanted = match?.toLowerCase();
    const entries = this.#entries.filter((entry) => entry.seq > seq && (!wanted || JSON.stringify(entry).toLowerCase().includes(wanted)));
    return { last: this.#seq, entries: entries.slice(-limit) };
  }
}

const MOUSE_BUTTONS = ["LeftButton", "MiddleButton", "RightButton"];

/** A key by the client's name, with modifiers as in bindings ("SHIFT-B"), as browser key events. */
export function keyEvent(name: string): KeyboardEventInit {
  const parts = name.toUpperCase().split("-");
  const key = parts.pop()!;
  const mods = new Set(parts);
  const named: Record<string, [string, string]> = {
    ENTER: ["Enter", "Enter"], ESCAPE: ["Escape", "Escape"], TAB: ["Tab", "Tab"], SPACE: [" ", "Space"],
    BACKSPACE: ["Backspace", "Backspace"], DELETE: ["Delete", "Delete"], UP: ["ArrowUp", "ArrowUp"],
    DOWN: ["ArrowDown", "ArrowDown"], LEFT: ["ArrowLeft", "ArrowLeft"], RIGHT: ["ArrowRight", "ArrowRight"],
    HOME: ["Home", "Home"], END: ["End", "End"], PAGEUP: ["PageUp", "PageUp"], PAGEDOWN: ["PageDown", "PageDown"],
  };
  let [eventKey, code] = named[key] ?? ["", ""];
  if (!code) {
    if (/^F\d{1,2}$/.test(key)) [eventKey, code] = [key, key];
    else if (/^[A-Z]$/.test(key)) [eventKey, code] = [mods.has("SHIFT") ? key : key.toLowerCase(), `Key${key}`];
    else if (/^\d$/.test(key)) [eventKey, code] = [key, `Digit${key}`];
    else throw new Error(`unknown key "${name}"`);
  }
  return { key: eventKey, code, shiftKey: mods.has("SHIFT"), ctrlKey: mods.has("CTRL"), altKey: mods.has("ALT"), bubbles: true, cancelable: true };
}

export interface AutomationHost {
  /** How often the page draws (?draw=light). */
  readonly drawPace?: DrawPace;
  readonly canvas: HTMLCanvasElement;
  locale(): string;
  /** The language switch, as the page's buttons do it. */
  switchLocale?(locale: "enGB" | "deDE"): void;
  view(): AutomationView | undefined;
  client(): WorldClient | undefined;
}

export class Automation {
  readonly errors = new Log<{ source: string; message: string }>(500);
  readonly events = new Log<{ event: string; args: unknown[] }>(3000);
  readonly packets = new Log<{ dir: "in" | "out"; opcode: string; size: number; hex: string }>(3000);
  readonly #host: AutomationHost;
  readonly #sessions = new WeakSet<WorldSession>();
  #captures: { region: Box | undefined; scale: number | undefined; resolve: (value: unknown) => void }[] = [];

  /** Tasks over 50 ms (the browser's long task entries), and the work time of each drawn frame. */
  readonly #longTasks: { start: number; duration: number }[] = [];
  readonly #frameTimes: number[] = [];

  constructor(host: AutomationHost) {
    this.#host = host;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) this.#longTasks.push({ start: Math.round(entry.startTime), duration: Math.round(entry.duration) });
        if (this.#longTasks.length > 1000) this.#longTasks.splice(0, this.#longTasks.length - 1000);
      }).observe({ type: "longtask", buffered: true });
    } catch { /* no long task timing in this browser */ }
    window.addEventListener("error", (event) => this.error("page", String(event.error ?? event.message)));
    window.addEventListener("unhandledrejection", (event) => this.error("page", String(event.reason)));
  }

  error(source: string, message: string): void {
    this.errors.push({ source, message });
  }

  /** A newly mounted interface: its events and Lua errors go to the logs. */
  attachInterface(runtime: UiRuntime): void {
    runtime.eventObservers.add((event, args) => this.events.push({ event, args: args.map(argValue) }));
  }

  /** A world session: its packets go to the log. */
  attachSession(session: WorldSession): void {
    // The same session goes on after a logout: one observer each.
    if (this.#sessions.has(session)) return;
    this.#sessions.add(session);
    session.packetObservers.add((dir, opcode, payload) => this.packets.push({
      dir, opcode: opcodeName(opcode), size: payload.byteLength,
      // Whole payloads up to 4 KiB (a compressed update object must inflate from the log).
      hex: [...payload.subarray(0, 4096)].map((byte) => byte.toString(16).padStart(2, "0")).join(""),
    }));
  }

  /** One frame's work (update and draw), in ms; `parts` what each step of it took. */
  frameTime(ms: number, parts?: Record<string, number>): void {
    this.#frameTimes.push(ms);
    if (this.#frameTimes.length > 600) this.#frameTimes.shift();
    for (const [part, value] of Object.entries(parts ?? {})) this.#parts.set(part, (this.#parts.get(part) ?? value) * 0.95 + value * 0.05);
  }

  readonly #parts = new Map<string, number>();

  /** Called right after each frame is drawn: the drawing buffer is still there to be read. */
  afterRender(): void {
    if (this.#captures.length === 0) return;
    const canvas = this.#host.canvas;
    for (const { region, scale, resolve } of this.#captures) {
      const unit = canvas.height / 768;
      const [sx, sy, sw, sh] = region
        ? [region.left * unit, canvas.height - (region.bottom + region.height) * unit, region.width * unit, region.height * unit]
        : [0, 0, canvas.width, canvas.height];
      const factor = scale ?? 1;
      const out = document.createElement("canvas");
      out.width = Math.max(1, Math.round(sw * factor));
      out.height = Math.max(1, Math.round(sh * factor));
      out.getContext("2d")!.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
      resolve({ width: out.width, height: out.height, png: out.toDataURL("image/png") });
    }
    this.#captures = [];
  }

  async run(command: string, args: Record<string, unknown> = {}): Promise<unknown> {
    // A page that draws rarely shows the current state first.
    if (this.#host.drawPace?.light && this.#host.view() && needsPicture(command)) await this.#host.drawPace.fresh();
    const view = this.#host.view();
    const need = () => {
      if (!view) throw new Error("no interface is running yet");
      return view;
    };
    switch (command) {
      case "state": return this.#state(view);
      case "lua": return runLua(need().ui.runtime, String(args["code"] ?? ""));
      case "frames": return frames(need().ui.runtime, need().layout, args as FrameQuery);
      case "texts": return texts(need().ui.runtime, need().layout);
      case "click": return this.#click(need(), String(args["target"]), String(args["button"] ?? "LeftButton"), Boolean(args["force"]));
      case "hover": return this.#point(need(), String(args["target"]), "move", "LeftButton", true);
      case "key": return this.#key(String(args["key"]), Number(args["hold"] ?? 0));
      case "type": {
        if (!need().input.type(String(args["text"] ?? ""))) throw new Error("no edit box has the focus");
        return { typed: true };
      }
      case "errors": case "events": case "packets":
        return this[command].since(Number(args["since"] ?? 0), args["match"] as string | undefined, Number(args["limit"] ?? 200));
      case "screenshot": {
        let region = args["region"] as Box | undefined;
        if (typeof args["frame"] === "string") {
          const found = findTarget(need().ui.runtime, need().layout, args["frame"]);
          const rect = found && need().layout.rect(found.frame);
          if (!rect) throw new Error(`no visible frame named or showing "${args["frame"]}"`);
          const margin = 8;
          region = { left: rect.left - margin, bottom: rect.bottom - margin, width: rect.width + 2 * margin, height: rect.height + 2 * margin };
        }
        return new Promise((resolve) => this.#captures.push({ region, scale: args["scale"] as number | undefined, resolve }));
      }
      case "wait": return this.#wait(args);
      case "walk-to": return this.#walkTo(args);
      case "camera": {
        const camera = need().world3d?.camera;
        if (!camera) throw new Error("no 3D world");
        if (typeof args["yaw"] === "number") camera.yaw = args["yaw"];
        if (typeof args["pitch"] === "number") camera.pitch = args["pitch"];
        if (typeof args["distance"] === "number") camera.distance = args["distance"];
        let aimed: unknown;
        if (args["at"] !== undefined) {
          // Look at the nearest object with this entry (or this GUID in hex).
          const client = this.#host.client();
          const me = client?.position;
          if (!client || !me) throw new Error("not in the world");
          const wanted = String(args["at"]).toLowerCase();
          const now = performance.now();
          const found = [...client.world.objects.values()]
            .filter((object) => object.guid.toString(16) === wanted || String(object.fields.get(3)) === wanted)
            .map((object) => ({ object, at: currentPosition(object, now) }))
            .filter((each): each is { object: typeof each.object; at: { x: number; y: number; z: number } } => each.at !== undefined)
            .sort((a, b) => Math.hypot(a.at.x - me.x, a.at.y - me.y) - Math.hypot(b.at.x - me.x, b.at.y - me.y))[0];
          if (!found) throw new Error(`no object "${wanted}" nearby`);
          camera.yaw = Math.atan2(found.at.y - me.y, found.at.x - me.x);
          aimed = { guid: found.object.guid.toString(16), distance: Math.round(Math.hypot(found.at.x - me.x, found.at.y - me.y)) };
        }
        if (args["face"]) {
          // The character turns to where the camera looks, as a right-button press on the world does.
          const box = this.#host.canvas.getBoundingClientRect();
          const width = 768 * box.width / box.height;
          this.#dispatch(width / 2, 740, "move", "RightButton");
          this.#dispatch(width / 2, 740, "down", "RightButton");
          this.#dispatch(width / 2, 740, "up", "RightButton");
        }
        return { yaw: camera.yaw, pitch: camera.pitch, distance: camera.distance, aimed };
      }
      case "click-unit":
      case "hover-unit": {
        // Clicks or points at a unit in the 3D world where it stands on the screen (its middle), through the real input path.
        const client = this.#host.client();
        const world = need().world3d;
        if (!client || !world) throw new Error("not in the world");
        const wanted = String(args["target"] ?? "").toLowerCase();
        const me = client.position;
        const now = performance.now();
        const found = [...client.world.objects.values()]
          .filter((object) => object.guid.toString(16) === wanted || String(object.fields.get(3)) === wanted)
          .map((object) => ({ object, at: currentPosition(object, now) }))
          .filter((each): each is { object: typeof each.object; at: { x: number; y: number; z: number } } => each.at !== undefined)
          .sort((a, b) => (me ? Math.hypot(a.at.x - me.x, a.at.y - me.y) - Math.hypot(b.at.x - me.x, b.at.y - me.y) : 0))[0];
        if (!found) throw new Error(`no unit "${wanted}" nearby`);
        const box = this.#host.canvas.getBoundingClientRect();
        const width = 768 * box.width / box.height;
        // Half the model's drawn height (the pick hits the mesh itself, so a small creature needs it).
        const placed = world.placedUnits().get(found.object);
        const middle = placed ? Math.max(0.1, (placed.top - placed.z) / 2) : 1;
        const centre = world.project([found.at.x, found.at.y, found.at.z + middle], width);
        if (!centre || centre.x < 0 || centre.x > width || centre.y < 0 || centre.y > 768) throw new Error("the unit is not on the screen (camera --at it first)");
        // Its middle may lie under a window (an addon's over a large chest): aim where it shows uncovered.
        const renderer = need().renderer;
        const free = (x: number, y: number) => { const frame = renderer.hitTest(x, y); return !frame || frame.name === "WorldFrame"; };
        const guid = found.object.guid;
        const hits = (x: number, y: number) => world.pick?.(x, y, width, client.world.player.guid, (each) => each === guid) === guid;
        const point = reachablePoint(centre, width, free, hits);
        if (!point) throw new Error(`the unit is covered by ${renderer.hitTest(centre.x, centre.y)?.name ?? "a frame"} wherever it shows`);
        this.#dispatch(point.x, point.y, "move", "LeftButton");
        const at = { x: Math.round(point.x), y: Math.round(point.y) };
        if (command === "hover-unit") return { guid: found.object.guid.toString(16), at, mouseover: client.world.mouseover?.toString(16) };
        const button = args["button"] === "RightButton" ? "RightButton" : "LeftButton";
        this.#dispatch(point.x, point.y, "down", button);
        this.#dispatch(point.x, point.y, "up", button);
        return { guid: found.object.guid.toString(16), at, target: client.world.target?.toString(16) };
      }
      case "objects": {
        const client = this.#host.client();
        if (!client) throw new Error("not in the world");
        const me = client.position;
        const list = [...client.world.objects.values()].map((object) => {
          const at = currentPosition(object, performance.now());
          return {
            guid: object.guid.toString(16), type: object.type, entry: object.fields.get(3), display: object.fields.get(object.type === 5 ? 8 : 0x43),
            at: at && [Math.round(at.x * 10) / 10, Math.round(at.y * 10) / 10, Math.round(at.z * 10) / 10],
            distance: at && me ? Math.round(Math.hypot(at.x - me.x, at.y - me.y)) : undefined, moving: Boolean(object.path),
          };
        }).sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
        return { count: list.length, objects: list.slice(0, Number(args["limit"] ?? 30)) };
      }
      case "gaps": {
        const report = apiGaps(need().ui.runtime, need().ui.loader.sources());
        const limit = Number(args["limit"] ?? 40);
        if (typeof args["match"] === "string") {
          const files = new RegExp(args["match"], "i");
          for (const list of [report.globals, report.methods]) {
            const kept = list.filter((gap) => gap.files.some((file) => files.test(file)));
            list.splice(0, list.length, ...kept);
          }
        }
        if (args["all"]) return { screen: need().screen, files: report.files, uses: report.uses, notImplemented: [...need().ui.runtime.notImplemented] };
        return { screen: need().screen, files: report.files, missingGlobals: report.globals.length, missingMethods: report.methods.length,
          globals: report.globals.slice(0, limit), methods: report.methods.slice(0, limit) };
      }
      case "perf": {
        const since = Number(args["since"] ?? 0);
        const times = [...this.#frameTimes].sort((a, b) => a - b);
        const at = (q: number) => Math.round((times[Math.min(times.length - 1, Math.floor(q * times.length))] ?? 0) * 10) / 10;
        return {
          now: Math.round(performance.now()),
          measures: performance.getEntriesByType("measure").map((entry) => ({ name: entry.name, ms: Math.round(entry.duration) })),
          longTasks: this.#longTasks.filter((task) => task.start >= since),
          frames: { count: times.length, medianMs: at(0.5), p95Ms: at(0.95), maxMs: at(1) },
          partsMs: Object.fromEntries([...this.#parts].map(([part, ms]) => [part, Math.round(ms * 100) / 100])),
        };
      }
      case "locale": {
        const next = args["locale"];
        if (next !== "enGB" && next !== "deDE") throw new Error("locale must be enGB or deDE");
        this.#host.switchLocale?.(next);
        return { switching: next };
      }
      case "reload": {
        const search = typeof args["search"] === "string" ? args["search"] : location.search;
        // Setting the query navigates by itself; a reload right after it would load the old address.
        setTimeout(() => { if (search === location.search) location.reload(); else location.search = search; }, 50);
        return { reloading: search };
      }
      default: throw new Error(`unknown command "${command}"`);
    }
  }

  #state(view: AutomationView | undefined): unknown {
    const client = this.#host.client();
    const runtime = view?.ui.runtime;
    const lua = (code: string) => (runtime ? runLua(runtime, code).values?.[0] : undefined);
    const player = client && view?.screen === "world" ? client.world.player : undefined;
    const cast = client?.casting.cast;
    return {
      screen: view?.screen ?? "loading",
      locale: this.#host.locale(),
      glueScreen: view?.screen === "glue" ? lua("CURRENT_GLUE_SCREEN") : undefined,
      player: player && {
        name: player.name, level: player.level, classId: player.classId, race: player.race,
        zone: lua("GetRealZoneText()"), subzone: lua("GetSubZoneText()"), map: player.map,
        position: client?.position, health: `${player.health}/${player.maxHealth}`,
      },
      casting: cast && { ...cast, name: client.spells.records.get(cast.spellId)?.name, remainingMs: Math.round(cast.end - performance.now()) },
      focus: runtime?.focused?.name,
      cursorItem: client?.cursor.held?.item.entry,
      hover: view?.input.hover?.name,
      windows: runtime ? openWindows(runtime) : [],
      world3d: view?.world3d && { ...view.world3d.stats() as object, camera: { yaw: view.world3d.camera.yaw, pitch: view.world3d.camera.pitch, distance: view.world3d.camera.distance } },
      logs: { errors: this.errors.last, events: this.events.last, packets: this.packets.last },
    };
  }

  /** Screen units to a pointer event on the canvas, through the real input path. */
  /** Walks to an object (entry or GUID) or a point along a path round the walls. */
  async #walkTo(args: Record<string, unknown>): Promise<unknown> {
    const view = this.#host.view();
    const world = view?.world3d;
    const mover = view?.mover;
    const client = this.#host.client();
    if (!view || !world || !mover || !client) throw new Error("not in the world");
    let goal: { x: number; y: number };
    if (typeof args["x"] === "number" && typeof args["y"] === "number") goal = { x: args["x"], y: args["y"] };
    else {
      const wanted = String(args["target"] ?? "").toLowerCase();
      const me = mover.position;
      const now = performance.now();
      const found = [...client.world.objects.values()]
        .filter((object) => object.guid.toString(16) === wanted || String(object.fields.get(3)) === wanted)
        .map((object) => currentPosition(object, now))
        .filter((at): at is NonNullable<typeof at> => at !== undefined)
        .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      if (!found) throw new Error(`no object "${wanted}" nearby`);
      goal = found;
    }
    const within = typeof args["within"] === "number" ? args["within"] : 2;
    const step = typeof args["step"] === "number" ? args["step"] : 1.5;
    const path = findPath(world, mover.position, goal, { budgetMs: 8000, step });
    if (!path) throw new Error("no way there through the loaded world");
    const lua = (code: string) => runLua(view.ui.runtime, code);
    const distance = () => Math.hypot(goal.x - mover.position.x, goal.y - mover.position.y);
    let moving = false;
    try {
      for (const waypoint of path.slice(1)) {
        const deadline = performance.now() + 15000;
        while (distance() > within && performance.now() < deadline) {
          const at = mover.position;
          if (Math.hypot(waypoint[0] - at.x, waypoint[1] - at.y) < 0.7) break;
          const yaw = Math.atan2(waypoint[1] - at.y, waypoint[0] - at.x);
          mover.face(yaw);
          world.camera.yaw = yaw;
          if (!moving) { lua("MoveForwardStart()"); moving = true; }
          await new Promise((resolve) => setTimeout(resolve, 40));
        }
        if (distance() <= within) break;
      }
    } finally {
      if (moving) lua("MoveForwardStop()");
    }
    return { arrived: distance() <= within + 0.5, distance: Math.round(distance() * 10) / 10, waypoints: path.length };
  }

  #dispatch(x: number, y: number, kind: "move" | "down" | "up", button: string): void {
    const canvas = this.#host.canvas;
    const box = canvas.getBoundingClientRect();
    const width = 768 * box.width / box.height;
    const init: PointerEventInit = {
      clientX: box.left + x / width * box.width, clientY: box.top + (1 - y / 768) * box.height,
      button: Math.max(0, MOUSE_BUTTONS.indexOf(button)), pointerType: "mouse", bubbles: true, cancelable: true,
    };
    (kind === "up" ? window : canvas).dispatchEvent(new PointerEvent(kind === "move" ? "pointermove" : kind === "down" ? "pointerdown" : "pointerup", init));
  }

  #point(view: AutomationView, target: string, kind: "move", button: string, force: boolean): unknown {
    const found = findTarget(view.ui.runtime, view.layout, target);
    if (!found) throw new Error(`no visible frame named or showing "${target}"`);
    if (!found.frame.isVisible()) throw new Error(`"${found.frame.name ?? target}" is not shown`);
    const hit = view.renderer.hitTest(found.x, found.y);
    if (!force && hit && hit !== found.frame && !isInside(hit, found.frame)) {
      throw new Error(`"${found.frame.name ?? target}" is covered by ${hit.name ?? hit.type} at (${Math.round(found.x)}, ${Math.round(found.y)})`);
    }
    this.#dispatch(found.x, found.y, kind, button);
    return { target: found.frame.name, hit: hit?.name ?? hit?.type, at: { x: Math.round(found.x), y: Math.round(found.y) } };
  }

  #click(view: AutomationView, target: string, button: string, force: boolean): unknown {
    const pointed = this.#point(view, target, "move", button, force) as { at: { x: number; y: number } };
    this.#dispatch(pointed.at.x, pointed.at.y, "down", button);
    this.#dispatch(pointed.at.x, pointed.at.y, "up", button);
    return { ...pointed, button };
  }

  async #key(name: string, holdMs: number): Promise<unknown> {
    const init = keyEvent(name);
    window.dispatchEvent(new KeyboardEvent("keydown", init));
    if (holdMs > 0) await new Promise((resolve) => setTimeout(resolve, holdMs));
    window.dispatchEvent(new KeyboardEvent("keyup", init));
    return { key: name, heldMs: holdMs };
  }

  async #wait(args: Record<string, unknown>): Promise<unknown> {
    const timeout = Number(args["timeoutMs"] ?? 10000);
    const started = performance.now();
    const event = typeof args["event"] === "string" ? args["event"] : undefined;
    const code = typeof args["lua"] === "string" ? args["lua"] : undefined;
    if (!event && !code) throw new Error("wait needs lua or event");
    const from = this.events.last;
    while (performance.now() - started < timeout) {
      if (event) {
        const seen = this.events.since(from).entries.find((entry) => entry.event === event);
        if (seen) return { ok: true, afterMs: Math.round(performance.now() - started), event: seen };
      } else {
        const view = this.#host.view();
        const result = view ? runLua(view.ui.runtime, code!) : undefined;
        if (result?.ok && result.values?.[0]) return { ok: true, afterMs: Math.round(performance.now() - started), value: result.values[0] };
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return { ok: false, afterMs: Math.round(performance.now() - started) };
  }
}

function isInside(frame: Frame, ancestor: Frame): boolean {
  for (let each: Frame | undefined = frame.parent; each; each = each.parent) if (each === ancestor) return true;
  return false;
}

function argValue(arg: ScriptArg): unknown {
  if (arg instanceof UiObject) return { $object: arg.type, name: arg.name };
  if (typeof arg === "object" && arg !== null) return String(arg);
  return arg;
}

/** Named, shown frames right below UIParent (or the glue parent): the windows that are open. */
function openWindows(runtime: UiRuntime): string[] {
  const root = runtime.frames.find((frame) => frame.name === "UIParent" || frame.name === "GlueParent");
  return runtime.frames
    .filter((frame) => frame.parent === root && frame.name && frame.isVisible() && hasArea(frame))
    .map((frame) => frame.name!);
}

function hasArea(frame: Frame): boolean {
  return frame.regions.length > 0 || frame.children.length > 0;
}

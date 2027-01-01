// GetRealmName, LoggingChat and LoggingCombat (Wow.exe 0x510e00, 0x4fbd00, 0x4fbd20).
import assert from "node:assert/strict";
import test from "node:test";
import { createInterface } from "../src/ui/Interface.ts";
import { installRealmLogApi, type LogSwitches } from "../src/world/RealmLogApi.ts";

function run(code: string, logs: LogSwitches = { chat: false, combat: false }, realm?: string): string {
  const { runtime } = createInterface();
  installRealmLogApi(runtime, { cvar: (name) => (name === "realmName" ? realm : undefined), logs });
  runtime.lua.run(`local t = {} local function add(...) t[#t + 1] = select("#", ...) .. ":" .. tostring((...)) end ${code} got = table.concat(t, ",")`, "=logs");
  runtime.lua.getGlobal("got");
  const text = runtime.lua.toString(-1) ?? "nil";
  runtime.lua.pop(1);
  return text;
}

test("GetRealmName answers the realm the client last entered", () => {
  assert.equal(run("add(GetRealmName())", undefined, "AzerothCore"), "1:AzerothCore");
  assert.equal(run("add(GetRealmName())"), "1:");
});

test("a log answers 1 while it is on and nil while it is off; no argument changes nothing", () => {
  assert.equal(run("add(LoggingCombat()) add(LoggingCombat(true)) add(LoggingCombat()) add(LoggingCombat(false)) add(LoggingCombat())"),
    "1:nil,1:1,1:1,1:nil,1:nil");
});

test("the argument is read by the client's flag reader: nil and 0 off, 1 and a table on", () => {
  assert.equal(run("add(LoggingChat(1)) add(LoggingChat(nil)) add(LoggingChat({})) add(LoggingChat(0)) add(LoggingChat('on')) add(LoggingChat('off'))"),
    "1:1,1:nil,1:1,1:nil,1:1,1:nil");
});

test("the two logs are switched apart and keep their state for the next interface (ReloadUI)", () => {
  const logs = { chat: false, combat: false };
  assert.equal(run("add(LoggingCombat(1)) add(LoggingChat())", logs), "1:1,1:nil");
  assert.equal(run("add(LoggingCombat()) add(LoggingChat())", logs), "1:1,1:nil");
});

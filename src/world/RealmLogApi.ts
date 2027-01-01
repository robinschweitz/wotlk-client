// The realm's name and the chat and combat log switches, as Wow.exe answers them to the world
// interface.

import { clientBoolean } from "../ui/methods.ts";
import type { UiRuntime } from "../ui/UiRuntime.ts";

/** Which logs are on (Wow.exe 0xb759d0: [0] chat, [1] combat). Off at start; kept over ReloadUI. */
export interface LogSwitches {
  chat: boolean;
  combat: boolean;
}

export interface RealmLogHost {
  cvar(name: string): string | undefined;
  readonly logs: LogSwitches;
}

export function installRealmLogApi(runtime: UiRuntime, host: RealmLogHost): void {
  // GetRealmName() (0x510e00): the CVar `realmName`, "Last realm connected to" (0x6b0dc0; "" when
  // never set), which entering a realm sets.
  runtime.setGlobalFunction("GetRealmName", (vm) => { vm.pushString(host.cvar("realmName") ?? ""); return 1; });

  // LoggingChat([on]) (0x4fbd00) and LoggingCombat([on]) (0x4fbd20), both through 0x4fbc60: with an
  // argument the switch is set by the flag reader 0x815500 (on when it cannot tell, and nil is off);
  // the answer is 1 while the log is on, else nil. Not built: the files themselves
  // (Logs\WoWChatLog.txt, Logs\WoWCombatLog.txt), so no line is written and the switch never falls
  // back to off because a file could not be opened.
  const logging = (name: string, log: keyof LogSwitches) => runtime.setGlobalFunction(name, (vm) => {
    if (vm.top() > 0) host.logs[log] = clientBoolean(vm, 1, true);
    if (host.logs[log]) vm.pushNumber(1);
    else vm.pushNil();
    return 1;
  });
  logging("LoggingChat", "chat");
  logging("LoggingCombat", "combat");
}

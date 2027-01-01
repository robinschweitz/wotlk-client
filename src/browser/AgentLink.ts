// Development: fetches automation commands from the gateway (started with --agent) and posts the
// answers back (src/gateway/AgentBridge.ts). Stops quietly when the gateway has no agent route.

import type { Automation } from "./Automation.ts";

/** Which page this is, and which test account it logs in: "1", or "2" / "3" with ?autologin=2 / =3. */
export function testPage(search: string): string {
  const slot = new URLSearchParams(search).get("autologin");
  return slot === "2" || slot === "3" ? slot : "1";
}

/** `page`: which page this is to the agent (`testPage`). */
export function linkAgent(gateway: string, automation: Automation, page = "1"): void {
  const loop = async () => {
    for (;;) {
      let response: Response;
      try {
        response = await fetch(`${gateway}/v1/dev/agent/next?page=${encodeURIComponent(page)}`, { cache: "no-store" });
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 2000)); // the gateway restarts
        continue;
      }
      if (response.status === 404) return; // no --agent
      if (response.status !== 200) {
        if (response.status !== 204) await new Promise((resolve) => setTimeout(resolve, 2000));
        continue;
      }
      const { id, command, args } = await response.json() as { id: number; command: string; args: Record<string, unknown> };
      // Run it without waiting: the page keeps polling while a long command (a walk) runs, so the
      // gateway does not take it for gone and other commands (state, screenshot) still reach it.
      void (async () => {
        let reply: { ok: boolean; result?: unknown; error?: string };
        try {
          reply = { ok: true, result: await automation.run(command, args) };
        } catch (error) {
          reply = { ok: false, error: error instanceof Error ? error.message : String(error) };
        }
        // text/plain keeps it a simple request (no preflight).
        await fetch(`${gateway}/v1/dev/agent/reply/${id}`, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(reply) })
          .catch(() => undefined);
      })();
    }
  };
  void loop();
}

// Development: up to three pages, each with its own test login (?autologin, =2, =3).
import assert from "node:assert/strict";
import test from "node:test";
import { testPage } from "../src/browser/AgentLink.ts";
import { loadTestLogin } from "../src/gateway/config.ts";

const config = { host: "127.0.0.1" } as Parameters<typeof loadTestLogin>[0];
const env = (slots: string[]) => Object.fromEntries(slots.flatMap((slot) => {
  const suffix = slot === "1" ? "" : `_${slot}`;
  return [[`TEST_ACCOUNT${suffix}`, `NAME${slot}`], [`TEST_PASSWORD${suffix}`, `secret${slot}`]];
}));

test("the page's number comes from ?autologin; anything unknown is page 1", () => {
  assert.equal(testPage(""), "1");
  assert.equal(testPage("?autologin"), "1");
  assert.equal(testPage("?locale=deDE&autologin=2"), "2");
  assert.equal(testPage("?autologin=3"), "3");
  assert.equal(testPage("?autologin=4"), "1");
});

test("each configured test account gets its slot; a missing one is left out", () => {
  const logins = (slots: string[]) => loadTestLogin(config, env(slots), "no-such-file");
  assert.deepEqual([...logins(["1"]).keys()], ["1"]);
  assert.deepEqual([...logins(["1", "2"]).keys()], ["1", "2"]);
  assert.deepEqual([...logins(["1", "2", "3"]).keys()], ["1", "2", "3"]);
  assert.deepEqual(logins(["1", "2", "3"]).get("3"), { account: "NAME3", password: "secret3" });
  assert.throws(() => logins(["2", "3"]), /TEST_ACCOUNT/);
});

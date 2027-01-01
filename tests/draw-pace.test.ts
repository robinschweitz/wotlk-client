// Development: ?draw=light draws four times a second, and at once when a command needs the picture.
import assert from "node:assert/strict";
import test from "node:test";
import { DrawPace, needsPicture } from "../src/browser/DrawPace.ts";

test("without ?draw=light every frame is drawn", () => {
  const pace = new DrawPace("?autologin=2&draw=full");
  assert.equal(pace.light, false);
  for (let now = 0; now < 100; now += 16) assert.equal(pace.due(now), true);
});

test("light drawing draws four times a second", () => {
  const pace = new DrawPace("?autologin&draw=light");
  let drawn = 0;
  for (let now = 0; now < 2000; now += 16) if (pace.due(now)) drawn++;
  assert.ok(drawn >= 7 && drawn <= 9, `${drawn} frames in 2 s`);
});

test("a waiting command is answered by the next frame, drawn after it asked", async () => {
  const pace = new DrawPace("?draw=light");
  assert.equal(pace.due(0), true);
  assert.equal(pace.due(16), false);
  let fresh = false;
  const waiting = pace.fresh().then(() => { fresh = true; });
  assert.equal(pace.due(32), true);
  await Promise.resolve();
  assert.equal(fresh, false, "not before the frame is drawn");
  pace.done();
  await waiting;
  assert.equal(pace.due(48), false, "one frame per request");
});

test("commands that read or click the picture draw first, the others do not", () => {
  for (const command of ["click", "hover", "click-unit", "hover-unit", "screenshot"]) assert.equal(needsPicture(command), true, command);
  for (const command of ["state", "lua", "wait", "events", "errors", "packets", "key"]) assert.equal(needsPicture(command), false, command);
});

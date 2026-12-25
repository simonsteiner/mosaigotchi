// The held stand-ins against the real engine: the shortest click on Pat,
// Shake or Blow has to reach the pet, and a letter typed into a field must
// not.

import assert from "node:assert/strict";
import { test } from "node:test";

import { EXAMPLES } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { adopt, enter, step } from "../engine/petFsm.ts";
import { MIC_BLOW, SHAKE_START_MS, TICK_MS } from "../engine/tuning.ts";
import {
  PetState,
  type HardwareInputEvent,
  type PetModel,
} from "../engine/types.ts";
import {
  BLOW_PRESS_MS,
  SHAKE_PRESS_MS,
  createLatch,
  createPatHold,
  typesText,
} from "./holds.ts";
import { PAT_AT, RUB_EVERY_MS } from "./pointer.ts";

const S = PetState;

function pet(): PetModel {
  const m = createModel(5);
  adopt(m, "MIRA", EXAMPLES[0]!.look, []);
  enter(m, S.Idle, []);
  m.nextGagMs = Infinity;
  return m;
}

test("a click on Pat, over before the next tick, still pats the pet", () => {
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set(true);
  hold.set(false);
  assert.equal(hold.due(10), true);
  assert.equal(hold.due(10 + TICK_MS), false, "one click, one rub");

  const m = pet();
  const rub: HardwareInputEvent = { type: "rub", ...PAT_AT };
  step(m, TICK_MS, [rub], { mic: 0, shaking: false, timeScale: 1 }, []);
  assert.equal(m.state, S.Pat);
});

test("a held Pat rubs at once and then at a finger's pace", () => {
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set(true);
  let rubs = 0;
  for (let t = 0; t <= RUB_EVERY_MS * 5; t += TICK_MS) {
    if (hold.due(t)) rubs++;
  }
  assert.ok(rubs >= 4 && rubs <= 6, String(rubs));
  hold.set(false);
  assert.equal(hold.due(RUB_EVERY_MS * 20), false);
});

test("a key that repeats while held does not start the hold over", () => {
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set(true);
  assert.equal(hold.due(0), true);
  hold.set(true);
  assert.equal(hold.due(TICK_MS), false);
});

test("a click on Shake lasts long enough for the engine to feel it", () => {
  assert.ok(SHAKE_PRESS_MS > SHAKE_START_MS);
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.set(true, 0);
  latch.set(false, 5);
  const m = pet();
  for (let t = 0; t < SHAKE_PRESS_MS + 500; t += TICK_MS) {
    const env = { mic: 0, shaking: latch.on(t), timeScale: 1 };
    step(m, TICK_MS, [], env, []);
    if (m.state === S.Shake) break;
  }
  assert.equal(m.state, S.Shake);
  assert.equal(latch.on(SHAKE_PRESS_MS + 1), false, "and then it is over");
});

test("a held Shake goes on for as long as it is held", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.set(true, 0);
  assert.equal(latch.on(SHAKE_PRESS_MS * 10), true);
  latch.set(false, SHAKE_PRESS_MS * 10);
  assert.equal(latch.on(SHAKE_PRESS_MS * 10 + 1), false);
});

test("a click on Blow cools the soup a little", () => {
  const latch = createLatch(BLOW_PRESS_MS);
  latch.set(true, 0);
  latch.set(false, 1);
  const m = pet();
  enter(m, S.SoupBlow, []);
  const before = m.heat;
  for (let t = 0; t < BLOW_PRESS_MS * 2; t += TICK_MS) {
    const env = { mic: latch.on(t) ? 1 : 0, shaking: false, timeScale: 1 };
    assert.ok(env.mic === 0 || env.mic >= MIC_BLOW);
    step(m, TICK_MS, [], env, []);
  }
  assert.ok(m.heat < before);
});

test("losing the window drops every hold", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.set(true, 0);
  latch.drop();
  assert.equal(latch.on(1), false);
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set(true);
  hold.drop();
  assert.equal(hold.due(1), false);
});

test("letters belong to a field that writes them, and to nothing else", () => {
  const input = (type?: string) => ({ tagName: "INPUT", type });
  for (const type of [undefined, "text", "search", "number", "email"]) {
    assert.equal(typesText(input(type)), true, String(type));
  }
  for (const type of ["range", "radio", "checkbox", "button", "submit"]) {
    assert.equal(typesText(input(type)), false, type);
  }
  assert.equal(typesText({ tagName: "TEXTAREA" }), true);
  assert.equal(typesText({ tagName: "SELECT" }), true);
  assert.equal(typesText({ tagName: "BUTTON" }), false);
  assert.equal(typesText({ tagName: "DIV" }), false);
  assert.equal(typesText({ tagName: "DIV", isContentEditable: true }), true);
});

test("a click on Shake at a scene that takes none does not shake the next", () => {
  // JOKE_ASK takes no shake. The click's latch outlasts the answer, and
  // what it shook at the question must not start a shake in the joke.
  const latch = createLatch(SHAKE_PRESS_MS);
  const m = pet();
  enter(m, S.JokeAsk, []);
  latch.set(true, 0);
  latch.set(false, 8);
  const seen = new Set<string>();
  for (let t = 0; t < SHAKE_PRESS_MS + 1500; t += TICK_MS) {
    // YES, 300 ms after the click.
    const answer = t >= 300 && t < 300 + TICK_MS;
    const inputs: HardwareInputEvent[] = answer
      ? [{ type: "tap", x: 20, y: 70 }]
      : [];
    const env = { mic: 0, shaking: latch.on(t), timeScale: 1 };
    step(m, TICK_MS, inputs, env, []);
    seen.add(m.state);
  }
  assert.equal(seen.has(S.JokeYes), true);
  assert.equal(seen.has(S.Shake), false);
});

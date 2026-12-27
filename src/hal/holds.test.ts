// The held stand-ins against the real engine: the shortest click on Pat,
// Shake or Blow has to reach the pet, and a letter typed into a field must
// not.

import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptsOf } from "../engine/accepts.ts";
import { heatOf } from "../engine/activities/soup/rules.ts";
import { SCRIPTS } from "../engine/dialogue.ts";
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
  createKeyHolds,
  createLatch,
  createPatHold,
  createStandIns,
  typesText,
  type KeyPress,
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
  hold.set("hand", true);
  hold.set("hand", false);
  assert.equal(hold.due(10), true);
  assert.equal(hold.due(10 + TICK_MS), false, "one click, one rub");

  const m = pet();
  const rub: HardwareInputEvent = { type: "rub", ...PAT_AT };
  step(m, TICK_MS, [rub], { mic: 0, shaking: false, timeScale: 1 }, []);
  assert.equal(m.state, S.Pat);
});

test("a held Pat rubs at once and then at a finger's pace", () => {
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("hand", true);
  let rubs = 0;
  for (let t = 0; t <= RUB_EVERY_MS * 5; t += TICK_MS) {
    if (hold.due(t)) rubs++;
  }
  assert.ok(rubs >= 4 && rubs <= 6, String(rubs));
  hold.set("hand", false);
  assert.equal(hold.due(RUB_EVERY_MS * 20), false);
});

test("a key that repeats while held does not start the hold over", () => {
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("hand", true);
  assert.equal(hold.due(0), true);
  hold.set("hand", true);
  assert.equal(hold.due(TICK_MS), false);
});

test("a click on Shake lasts long enough for the engine to feel it", () => {
  assert.ok(SHAKE_PRESS_MS > SHAKE_START_MS);
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("hand", 0, true);
  latch.up("hand");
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
  latch.down("hand", 0, true);
  assert.equal(latch.on(SHAKE_PRESS_MS * 10), true);
  latch.up("hand");
  assert.equal(latch.on(SHAKE_PRESS_MS * 10 + 1), false);
});

test("a click on Blow cools the soup a little", () => {
  const latch = createLatch(BLOW_PRESS_MS);
  latch.down("hand", 0, true);
  latch.up("hand");
  const m = pet();
  enter(m, S.SoupBlow, []);
  const before = heatOf(m);
  for (let t = 0; t < BLOW_PRESS_MS * 2; t += TICK_MS) {
    const env = { mic: latch.on(t) ? 1 : 0, shaking: false, timeScale: 1 };
    assert.ok(env.mic === 0 || env.mic >= MIC_BLOW);
    step(m, TICK_MS, [], env, []);
  }
  assert.ok(heatOf(m) < before);
});

test("losing the window drops every hold", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("hand", 0, true);
  latch.drop();
  assert.equal(latch.on(1), false);
  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("hand", true);
  hold.drop();
  assert.equal(hold.due(1), false);
});

test("letting go of the key does not end what the hand still holds", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("hand", 0, true);
  latch.down("key", 1000, true);
  latch.up("key");
  assert.equal(latch.on(5000), true, "the hand is still down");
  latch.up("hand");
  assert.equal(latch.on(6000), false);

  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("hand", true);
  assert.equal(hold.due(0), true);
  hold.set("key", true);
  hold.set("key", false);
  assert.equal(hold.due(RUB_EVERY_MS), true, "the hand is still down");
  hold.set("hand", false);
  assert.equal(hold.due(RUB_EVERY_MS * 2), false);
});

test("the key alone holds a stand-in, and ends it", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("key", 0, true);
  assert.equal(latch.on(SHAKE_PRESS_MS * 10), true, "held by the key");
  latch.up("key");
  assert.equal(latch.on(SHAKE_PRESS_MS * 10 + 1), false);

  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("key", true);
  assert.equal(hold.due(0), true, "one rub at once");
  assert.equal(hold.due(TICK_MS), false);
  assert.equal(hold.due(RUB_EVERY_MS), true, "and then at a finger's pace");
  hold.set("key", false);
  assert.equal(hold.due(RUB_EVERY_MS * 2), false);

  // A tap of the key that is over before the next frame still pats.
  hold.set("key", true);
  hold.set("key", false);
  assert.equal(hold.due(RUB_EVERY_MS * 2 + 1), true);
  assert.equal(hold.due(RUB_EVERY_MS * 4), false, "one tap, one rub");
});

test("letting go of the hand does not end what the key still holds", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("key", 0, true);
  latch.down("hand", 1000, true);
  latch.up("hand");
  assert.equal(latch.on(5000), true, "the key is still down");

  const hold = createPatHold(RUB_EVERY_MS);
  hold.set("key", true);
  assert.equal(hold.due(0), true);
  hold.set("hand", true);
  assert.equal(hold.due(TICK_MS), true, "a hand beside the key pats at once");
  hold.set("hand", false);
  assert.equal(hold.due(TICK_MS + RUB_EVERY_MS), true, "the key is still down");
});

const down = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({
  type: "keydown",
  key,
  code: `Key${key.toUpperCase()}`,
  ...more,
});
const up = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({
  ...down(key, more),
  type: "keyup",
});

test("P, S and B press their stand-ins, and a key let go is let go", () => {
  const keys = createKeyHolds();
  assert.deepEqual(keys.read(down("p"), false), [["pat", true]]);
  assert.deepEqual(keys.read(down("s"), false), [["shake", true]]);
  assert.deepEqual(keys.read(down("b"), false), [["blow", true]]);
  assert.deepEqual(keys.read(down("S", { code: "KeyS" }), false), [
    ["shake", true],
  ]);
  // The focus went into a text field while the key was down.
  assert.deepEqual(keys.read(up("s"), true), [["shake", false]]);
  // Ctrl went down while it was held.
  assert.deepEqual(keys.read(up("p", { ctrlKey: true }), false), [
    ["pat", false],
  ]);
});

test("a key let go under a modifier is let go by the physical key", () => {
  const keys = createKeyHolds();
  keys.read(down("s"), false);
  // Option makes another letter of S on a Mac; the key is the same one.
  const other: KeyPress = { type: "keyup", key: "ß", code: "KeyS" };
  assert.deepEqual(keys.read({ ...other, altKey: true }, false), [
    ["shake", false],
  ]);

  // A letter let go under Command sends no keyup: Command's own does.
  keys.read(down("s"), false);
  keys.read(down("p"), false);
  const meta: KeyPress = { type: "keyup", key: "Meta", code: "MetaLeft" };
  assert.deepEqual(keys.read(meta, false).sort(), [
    ["pat", false],
    ["shake", false],
  ]);
  assert.deepEqual(keys.read(meta, false), [], "nothing is left to let go");
});

test("a shortcut and a typed letter do not reach the pet", () => {
  const keys = createKeyHolds();
  for (const mod of ["ctrlKey", "metaKey", "altKey"] as const) {
    assert.deepEqual(keys.read(down("s", { [mod]: true }), false), [], mod);
  }
  assert.deepEqual(keys.read(down("s"), true), [], "typed into a field");
  assert.deepEqual(keys.read(down("x"), false), [], "no stand-in");
  assert.deepEqual(keys.read({ type: "keydown" }, false), [], "no key");
  // None of them is held, so none is let go by Command either.
  const meta: KeyPress = { type: "keyup", key: "Meta", code: "MetaLeft" };
  assert.deepEqual(keys.read(meta, false), []);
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

/** A click: a press of a few milliseconds. */
const click = (at: number): [number, number] => [at, at + 8];

/**
 * The scenes seen when Shake is pressed from and to each time of
 * `presses` and YES is tapped at `answerAt`, through the page's own
 * stand-ins: a press asks what the pet takes when it begins.
 */
function shakeRun(
  m: PetModel,
  presses: readonly [number, number][],
  ms: number,
  answerAt: number = Infinity,
): string[] {
  const hands = createStandIns(RUB_EVERY_MS, () => acceptsOf(m));
  const seen: string[] = [m.state];
  const now = (at: number, t: number): boolean => at >= t && at < t + TICK_MS;
  for (let t = 0; t < ms; t += TICK_MS) {
    for (const [from, to] of presses) {
      if (now(from, t)) hands.hold("shake", "hand", true, from);
      if (now(to, t)) hands.hold("shake", "hand", false, to);
    }
    const inputs: HardwareInputEvent[] = now(answerAt, t)
      ? [{ type: "tap", x: 20, y: 70 }]
      : [];
    const env = { mic: 0, shaking: hands.shaking(t), timeScale: 1 };
    step(m, TICK_MS, inputs, env, []);
    if (seen.at(-1) !== m.state) seen.push(m.state);
  }
  return seen;
}

test("each stand-in asks what the pet takes of its own kind", () => {
  // The idle pet takes a shake and no blow, the soup a blow and no shake.
  const m = pet();
  const hands = createStandIns(RUB_EVERY_MS, () => acceptsOf(m));
  const click = (which: "shake" | "blow", at: number): void => {
    hands.hold(which, "hand", true, at);
    hands.hold(which, "hand", false, at + 8);
  };
  click("shake", 0);
  click("blow", 0);
  assert.equal(hands.shaking(100), true, "Shake at the idle pet");
  assert.equal(hands.blowing(100), false, "Blow at the idle pet");

  enter(m, S.SoupBlow, []);
  click("shake", 1000);
  click("blow", 1000);
  assert.equal(hands.shaking(1100), false, "Shake at the soup");
  assert.equal(hands.blowing(1100), true, "Blow at the soup");

  hands.hold("pat", "hand", true, 2000);
  assert.equal(hands.patDue(2000), true);
  hands.drop();
  assert.equal(hands.blowing(1100), false, "dropped");
  assert.equal(hands.patDue(2000 + RUB_EVERY_MS), false, "dropped");
});

test("a press the pet does not take is only as long as it is held", () => {
  const latch = createLatch(SHAKE_PRESS_MS);
  latch.down("hand", 0, false);
  assert.equal(latch.on(4), true, "held");
  latch.up("hand");
  assert.equal(latch.on(9), false, "no minimum");

  // It does not end a press that counted and is still running.
  latch.down("hand", 100, true);
  latch.up("hand");
  latch.down("hand", 200, false);
  latch.up("hand");
  assert.equal(latch.on(100 + SHAKE_PRESS_MS - 1), true);
  assert.equal(latch.on(100 + SHAKE_PRESS_MS), false);
});

test("a key that repeats is no new press, a hand beside the key is one", () => {
  // S held from a resting scene on: its repeats in the next scene must
  // not turn into a press with a minimum.
  const held = createLatch(SHAKE_PRESS_MS);
  held.down("key", 0, false);
  held.down("key", 100, true);
  held.up("key");
  assert.equal(held.on(120), false, "a repeat is no new press");

  // The hand clicked at a ready Shake while the key is still down from
  // the resting scene is a press of its own, and counts.
  const both = createLatch(SHAKE_PRESS_MS);
  both.down("key", 0, false);
  both.down("hand", 100, true);
  both.up("hand");
  both.up("key");
  assert.equal(both.on(200), true, "the click has its minimum");
});

test("a click on Shake at a scene that takes none does not shake the next", () => {
  // JOKE_ASK takes no shake. The click must not start a shake in the
  // joke: not when the answer comes late, and not when it comes at once.
  for (const gap of [0, TICK_MS, 125, 150, 300]) {
    const m = pet();
    enter(m, S.JokeAsk, []);
    const seen = shakeRun(m, [click(0)], 4000, gap);
    assert.equal(seen.includes(S.JokeYes), true, `answer after ${gap} ms`);
    assert.equal(seen.includes(S.Shake), false, `answer after ${gap} ms`);
  }
});

const DIZZY_MS = SCRIPTS[S.Dizzy].ms;

test("a click on Shake as a scene that takes none ends does not shake either", () => {
  // DIZZY plays to its end by itself, 100 ms after the click.
  const m = pet();
  enter(m, S.Dizzy, []);
  const seen = shakeRun(m, [click(DIZZY_MS - 100)], DIZZY_MS + 3000);
  assert.deepEqual(seen, [S.Dizzy, S.Idle]);
});

test("the next click, at a Shake that is ready again, shakes the pet", () => {
  // Two clicks across the end of DIZZY: the first rests, the second
  // counts, however soon it comes.
  for (const gap of [150, 300, 450]) {
    const m = pet();
    enter(m, S.Dizzy, []);
    const first = DIZZY_MS - 100;
    const seen = shakeRun(
      m,
      [click(first), click(first + gap)],
      DIZZY_MS + 3000,
    );
    assert.deepEqual(seen.slice(0, 3), [S.Dizzy, S.Idle, S.Shake], `${gap} ms`);
  }
  // And somebody who keeps clicking all through DIZZY shakes it after.
  const m = pet();
  enter(m, S.Dizzy, []);
  const many = Array.from({ length: 20 }, (_, i) => click(i * 300));
  const seen = shakeRun(m, many, DIZZY_MS + 5000);
  assert.deepEqual(seen.slice(0, 3), [S.Dizzy, S.Idle, S.Shake]);
});

test("a hand that stays down on a resting Shake shakes once the scene is over", () => {
  // Held from the middle of DIZZY on: a real hold, not a click's
  // minimum, so it counts from the idle pet like a shake of the device,
  // within a second of the scene's end.
  const m = pet();
  enter(m, S.Dizzy, []);
  const seen = shakeRun(m, [[DIZZY_MS / 2, Infinity]], DIZZY_MS + 1000);
  assert.deepEqual(seen, [S.Dizzy, S.Idle, S.Shake]);
});

test("a shake that goes on after the pet got dizzy shakes it again", () => {
  // Held from the idle pet on: SHAKE, DIZZY, and SHAKE again for as
  // long as it is held.
  const m = pet();
  const env = { mic: 0, shaking: true, timeScale: 1 };
  const seen: string[] = [];
  for (let t = 0; t < 12000; t += TICK_MS) {
    step(m, TICK_MS, [], env, []);
    if (seen.at(-1) !== m.state) seen.push(m.state);
  }
  assert.deepEqual(seen.slice(0, 5), [
    S.Idle,
    S.Shake,
    S.Dizzy,
    S.Idle,
    S.Shake,
  ]);
});

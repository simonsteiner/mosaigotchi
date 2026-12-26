// What blinks on the screen keeps one time: the reel's 600 ms, two thirds
// on. A sub that asks for a touch pulses with it, as do the low meter, the
// battery icon, the breath gusts and the adoption cursor. Each test steps
// the real state machine or draws the real frame and reads it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptsOf } from "../accepts.ts";
import { FEED_LINES, SCRIPTS } from "../dialogue.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { PLAIN_LOOK } from "../looks.ts";
import { createModel } from "../model.ts";
import { adopt, enter, step } from "../petFsm.ts";
import { C } from "../palette.ts";
import { PULSE_MS, PULSE_ON_MS, TICK_MS } from "../tuning.ts";
import {
  PetState,
  SCREEN,
  type PetModel,
  type PetStateId,
  type Script,
} from "../types.ts";
import { BAND_H, CAPTION_ROWS, METER_X, METER_Y, pulseOn } from "./hud.ts";
import { createView, render, type View } from "./scene.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };

function pet(state: PetStateId): PetModel {
  const m = createModel(7);
  adopt(m, "MIRA", PLAIN_LOOK, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

/** The frame of `m` as the view's clock reads `t`. */
function frameAt(m: PetModel, t: number): FrameBuffer {
  const view = createView();
  view.t = t - TICK_MS;
  view.band = BAND_H;
  const fb = createFb();
  render(fb, m, view, TICK_MS);
  return fb;
}

/** Where two frames differ: the box and the number of pixels. */
function diff(a: FrameBuffer, b: FrameBuffer) {
  const box = { x0: SCREEN, y0: SCREEN, x1: -1, y1: -1, n: 0 };
  a.forEach((c, i) => {
    if (c === b[i]) return;
    const x = i % SCREEN;
    const y = Math.floor(i / SCREEN);
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y);
    box.y1 = Math.max(box.y1, y);
    box.n++;
  });
  return box;
}

/** Lit pixels of the sub's line: the band under its top edge. */
function subLit(fb: FrameBuffer): number {
  let n = 0;
  for (let i = (SCREEN - BAND_H + 1) * SCREEN; i < fb.length; i++) {
    if (fb[i]) n++;
  }
  return n;
}

/** Two moments of one beat of the idle bob, one lit and one dark. */
const ON_T = 250;
const OFF_T = 500;

test("the pulse is 600 ms long and on for two thirds of it", () => {
  assert.equal(PULSE_MS, 600);
  assert.equal(PULSE_ON_MS * 3, PULSE_MS * 2);
  const view: View = createView();
  let on = 0;
  for (let t = 0; t < PULSE_MS * 5; t++) {
    view.t = t;
    if (pulseOn(view)) on++;
    assert.equal(pulseOn(view), t % PULSE_MS < PULSE_ON_MS);
  }
  assert.equal(on, PULSE_ON_MS * 5);
  view.t = ON_T;
  assert.equal(pulseOn(view), true);
  view.t = OFF_T;
  assert.equal(pulseOn(view), false);
});

test("a sub that asks for a touch pulses, any other stands still", () => {
  const watch = (state: PetStateId, from: number, ms: number): number[] => {
    const m = pet(state);
    const view = createView();
    const fb = createFb();
    const seen: number[] = [];
    for (let t = 0; t < from + ms; t += TICK_MS) {
      step(m, TICK_MS, [], ENV, []);
      render(fb, m, view, TICK_MS);
      assert.equal(m.state, state);
      if (t >= from) seen.push(subLit(fb));
    }
    return seen;
  };
  const asks = watch(S.PatAsk, 500, 3 * PULSE_MS);
  assert.equal(pet(S.PatAsk).stage.pulse, true);
  const shown = asks.filter((n) => n > 0).length / asks.length;
  assert.ok(shown > 0.6 && shown < 0.73, `shown ${shown} of the time`);
  let gaps = 0;
  asks.forEach((n, i) => {
    if (n === 0 && asks[i - 1]! > 0) gaps++;
  });
  assert.equal(gaps, 3, "one gap a cycle");

  const tells = watch(S.Dizzy, 3000, 3 * PULSE_MS);
  assert.ok(tells.every((n) => n > 0 && n === tells[0]));
});

test("a pulse goes with a sub, in a state that takes a tap or a rub", () => {
  const pulsing: PetStateId[] = [];
  for (const [state, script] of Object.entries(SCRIPTS) as [
    PetStateId,
    Script,
  ][]) {
    for (const b of script.beats) {
      if (b.pulse === undefined) continue;
      assert.equal(b.pulse, true, `${state}: leave it out instead`);
      assert.ok(b.sub, `${state}: a pulse without a sub`);
      const takes = acceptsOf(pet(state));
      assert.ok(takes.tap || takes.rub, `${state} takes no touch`);
      pulsing.push(state);
    }
  }
  assert.deepEqual(pulsing.sort(), [S.Chore, S.Hiccup, S.PatAsk, S.Style]);
});

test("the next sub stops the pulse", () => {
  const style = pet(S.Style);
  assert.equal(style.stage.pulse, true);
  for (let t = 0; t < 1700; t += TICK_MS) step(style, TICK_MS, [], ENV, []);
  assert.equal(style.stage.sub, "STUNNING");
  assert.equal(style.stage.pulse, false);

  const feed = pet(S.Feed);
  feed.stats.fullness = 10;
  for (let t = 0; t < 2600; t += TICK_MS) step(feed, TICK_MS, [], ENV, []);
  assert.equal(feed.stage.sub, FEED_LINES.more);
  assert.equal(feed.stage.pulse, true, "tap for more asks for a tap");
  const full = pet(S.Feed);
  full.stats.fullness = 99;
  for (let t = 0; t < 2600; t += TICK_MS) step(full, TICK_MS, [], ENV, []);
  assert.equal(full.stage.sub, FEED_LINES.full);
  assert.equal(full.stage.pulse, false, "a full pet asks for nothing");
});

test("the low meter blinks its last segment on the pulse", () => {
  const m = pet(S.Idle);
  m.plugged = false;
  m.battery = 60;
  m.stats = { fullness: 10, affection: 60, ego: 60 };
  const d = diff(frameAt(m, ON_T), frameAt(m, OFF_T));
  // Five by two, the lowest segment of the fullness meter.
  assert.equal(d.n, 10);
  assert.deepEqual([d.x0, d.x1], [METER_X[0]! + 1, METER_X[0]! + 5]);
  assert.equal(d.y1 - d.y0, 1);
  assert.ok(d.y0 > METER_Y[0]!);
  const at = d.y0 * SCREEN + d.x0;
  assert.equal(frameAt(m, ON_T)[at], C.Red);
  assert.notEqual(frameAt(m, OFF_T)[at], C.Red);
  // A meter that is not low keeps still.
  m.stats.fullness = 60;
  assert.equal(diff(frameAt(m, ON_T), frameAt(m, OFF_T)).n, 0);
});

test("the battery icon and the adoption cursor blink on the pulse", () => {
  const low = pet(S.BatteryLow);
  low.plugged = false;
  low.battery = 10;
  const d = diff(frameAt(low, ON_T), frameAt(low, OFF_T));
  assert.ok(d.n > 40, "the battery beside the head");
  assert.ok(d.x0 >= SCREEN - 22 && d.y0 >= CAPTION_ROWS, JSON.stringify(d));
  assert.ok(d.y1 - d.y0 < 10 && d.x1 - d.x0 < 20, JSON.stringify(d));

  const adopting = createModel(7);
  enter(adopting, S.Adopt, []);
  const c = diff(frameAt(adopting, ON_T), frameAt(adopting, OFF_T));
  // The cursor after the prompt: two by seven.
  assert.equal(c.n, 14);
  assert.deepEqual([c.x1 - c.x0, c.y1 - c.y0], [1, 6]);
  assert.ok(c.y1 < CAPTION_ROWS);
});

test("the breath gusts wait on the pulse until somebody blows", () => {
  // The first gust: grey when lit, slate between.
  const at = 34 * SCREEN + 2;
  const m = pet(S.SoupBlow);
  assert.equal(frameAt(m, ON_T)[at], C.Grey);
  assert.equal(frameAt(m, OFF_T)[at], C.Slate);
  assert.equal(frameAt(m, ON_T + PULSE_MS)[at], C.Grey);
});

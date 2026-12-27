// The small thing beside the pet's head (a thought bubble, a rain cloud,
// circling stars) is on the stage: a beat puts it there and a beat takes
// it away, and the picture goes by the stage alone. Each test steps the
// real state machine or draws the real frame and reads it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../dialogue.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { ENV, pet, run } from "../testKit.ts";
import { TICK_MS } from "../tuning.ts";
import {
  EXTRA_IDS,
  PetState,
  type ExtraId,
  type PetModel,
  type PetStateId,
  type Script,
} from "../types.ts";
import { step } from "../petFsm.ts";
import { BAND_H } from "./hud.ts";
import { createView, render } from "./scene.ts";

const S = PetState;
/** Every extra there is: the type is made from the same list. */
const EXTRAS = EXTRA_IDS.filter((id) => id !== "none");

function frame(m: PetModel): FrameBuffer {
  const view = createView();
  view.band = BAND_H;
  const fb = createFb();
  render(fb, m, view, TICK_MS);
  return fb;
}

const differ = (a: FrameBuffer, b: FrameBuffer): boolean =>
  a.some((c, i) => c !== b[i]);

/** The extra on stage once the state's clock has passed `ms`. */
function extraAt(state: PetStateId, ms: number): ExtraId {
  const m = pet(state);
  for (let t = 0; t < ms; t += TICK_MS) step(m, TICK_MS, [], ENV, []);
  assert.equal(m.state, state, `${state} is over before ${ms} ms`);
  return m.stage.extra;
}

test("a scene opens with no extra unless a beat asks for one", () => {
  const m = pet(S.Dizzy);
  assert.equal(m.stage.extra, "stars");
  run(m, 6000, { until: (p) => p.state === S.Idle });
  assert.equal(m.state, S.Idle);
  assert.equal(m.stage.extra, "none");
});

test("every extra shows where the stage draws the pet whole", () => {
  assert.ok(EXTRAS.length >= 9);
  // A scene that has none of its own, standing and at a question.
  for (const state of [S.Adore, S.JokeAsk]) {
    const bare = pet(state);
    assert.equal(bare.stage.extra, "none", state);
    for (const extra of EXTRAS) {
      const m = pet(state);
      m.stage.extra = extra;
      assert.ok(differ(frame(bare), frame(m)), `${state}: ${extra}`);
    }
  }
});

test("a scene's picture goes by the stage, not by its name", () => {
  for (const state of [S.Dizzy, S.Overthink, S.PatAsk, S.SpaceAsk]) {
    const m = pet(state);
    const bare = pet(state);
    bare.stage.extra = "none";
    assert.ok(differ(frame(m), frame(bare)), `${state} shows its extra`);
    // The same scene with another extra is another picture: nothing is
    // drawn by the state's name.
    const other = pet(state);
    other.stage.extra = state === S.Dizzy ? "cloud" : "stars";
    assert.ok(differ(frame(m), frame(other)), state);
  }
});

test("each scene has its extra for as long as it used to", () => {
  // Through the whole scene.
  const whole: [PetStateId, ExtraId][] = [
    [S.Overthink, "bubble"],
    [S.HotTake, "speech"],
    [S.Charged, "bolt"],
    [S.PatAsk, "hand"],
    [S.ChoreIgnored, "cloud"],
    [S.Dizzy, "stars"],
    [S.SpaceAsk, "bangs"],
  ];
  for (const [state, extra] of whole) {
    const ms = SCRIPTS[state].ms || 4000;
    assert.equal(extraAt(state, 0), extra, state);
    assert.equal(extraAt(state, ms - 2 * TICK_MS), extra, `${state}, late`);
  }
  // The cloud of the return goes when the sulk does.
  assert.equal(extraAt(S.Return, 0), "cloud");
  assert.equal(extraAt(S.Return, 2400 - TICK_MS), "cloud");
  assert.equal(extraAt(S.Return, 2400 + TICK_MS), "none");
  // A wink sparkles for 600 ms.
  assert.equal(extraAt(S.Flirt, 0), "spark");
  assert.equal(extraAt(S.Flirt, 600 - TICK_MS), "spark");
  assert.equal(extraAt(S.Flirt, 600 + TICK_MS), "none");
  // The soup alarms once it is lava.
  assert.equal(extraAt(S.SoupIntro, 1300 - TICK_MS), "none");
  assert.equal(extraAt(S.SoupIntro, 1300 + TICK_MS), "bangs");
});

test("the low battery keeps its icon while the pet begs", () => {
  const m = pet(S.BatteryLow);
  m.plugged = false;
  m.battery = 5;
  assert.equal(m.stage.extra, "battery");
  run(m, 3000);
  assert.equal(m.state, S.BatteryLow);
  assert.equal(m.stage.extra, "battery");
});

test("a script names an extra only where one is drawn", () => {
  let named = 0;
  for (const [state, script] of Object.entries(SCRIPTS) as [
    PetStateId,
    Script,
  ][]) {
    for (const beat of script.beats) {
      if (!beat.extra || beat.extra === "none") continue;
      named++;
      const m = pet(state);
      if (state === S.BatteryLow) {
        m.plugged = false;
        m.battery = 5;
      }
      while (m.stateMs <= beat.at) step(m, TICK_MS, [], ENV, []);
      assert.equal(m.state, state, `${state} is over before ${beat.at} ms`);
      assert.equal(m.stage.extra, beat.extra, state);
      // A scene with a picture of its own, a card or a close-up shows no
      // extra: a beat that names one there would do nothing. It has to
      // show at some moment while it is on stage (the ignored chore opens
      // on a close-up, and its cloud comes after).
      let shown = false;
      while (!shown && m.state === state && m.stage.extra === beat.extra) {
        const with_ = frame(m);
        m.stage.extra = "none";
        shown = differ(with_, frame(m));
        m.stage.extra = beat.extra;
        step(m, TICK_MS, [], ENV, []);
      }
      assert.ok(shown, `${state}: ${beat.extra} is never drawn`);
    }
  }
  assert.ok(named >= 11);
});

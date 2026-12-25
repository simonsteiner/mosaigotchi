// acceptsOf() against the state machine itself: for every state, a touch
// or a sensor counts as taken exactly when stepping the real engine with
// it leaves the pet somewhere else than stepping without it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptsOf } from "./accepts.ts";
import { EXAMPLES } from "./looks.ts";
import { createModel } from "./model.ts";
import { onInput as onInputOnly } from "./modes.ts";
import { adopt, enter, step } from "./petFsm.ts";
import * as T from "./tuning.ts";
import {
  PetState,
  type Effect,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
} from "./types.ts";

const S = PetState;
const MID = 40;

/** A pet in `state`, off the charger, as the page meets it. */
function petIn(state: PetStateId): PetModel {
  const m = createModel(7);
  adopt(m, "MIRA", EXAMPLES[0]!.look, []);
  m.plugged = false;
  if (state === S.Adopt) enter(m, S.Adopt, []);
  else if (state === S.Boot) m.state = S.Boot;
  else enter(m, state, []);
  if (state === S.Dead) m.battery = 0;
  // Low enough to keep begging, with enough left to last the test.
  if (state === S.BatteryLow) m.battery = T.BATTERY_LOW / 2;
  m.nextGagMs = Infinity;
  return m;
}

interface Run {
  inputs?: HardwareInputEvent[];
  mic?: number;
  shaking?: boolean;
  ms?: number;
}

/** The pet and what it asked of the hardware after `ms` in `state`. */
function after(state: PetStateId, o: Run): string {
  const m = petIn(state);
  const out: Effect[] = [];
  const env = { mic: o.mic ?? 0, shaking: o.shaking ?? false, timeScale: 1 };
  let inputs = o.inputs ?? [];
  const ms = o.ms ?? T.TICK_MS;
  for (let t = 0; t < ms; t += T.TICK_MS) {
    step(m, T.TICK_MS, inputs, env, out);
    inputs = [];
  }
  // shakeMs only counts the sensor; it is no reaction of the pet.
  return JSON.stringify([{ ...m, shakeMs: 0 }, out]);
}

const STATES = Object.values(PetState);
const TOUCHES: Record<"tap" | "swipe" | "rub", HardwareInputEvent[]> = {
  // In the middle, and on each answer of a choice.
  tap: [
    { type: "tap", x: MID, y: MID },
    { type: "tap", x: 20, y: 70 },
    { type: "tap", x: 60, y: 70 },
  ],
  swipe: [
    { type: "swipe", step: 1 },
    { type: "swipe", step: -1 },
  ],
  rub: [{ type: "rub", x: MID, y: 24 }],
};

for (const kind of ["tap", "swipe", "rub"] as const) {
  test(`a ${kind} is taken exactly where acceptsOf says so`, () => {
    for (const state of STATES) {
      const quiet = after(state, {});
      const taken = TOUCHES[kind].some(
        (ev) => after(state, { inputs: [ev] }) !== quiet,
      );
      assert.equal(acceptsOf(petIn(state))[kind], taken, state);
    }
  });
}

test("a shake is taken exactly where acceptsOf says so", () => {
  const ms = T.SHAKE_START_MS + 4 * T.TICK_MS;
  for (const state of STATES) {
    const taken = after(state, { shaking: true, ms }) !== after(state, { ms });
    assert.equal(acceptsOf(petIn(state)).shake, taken, state);
  }
});

test("blowing is taken exactly where acceptsOf says so", () => {
  const ms = 6 * T.TICK_MS;
  for (const state of STATES) {
    const taken = after(state, { mic: 1, ms }) !== after(state, { ms });
    assert.equal(acceptsOf(petIn(state)).blow, taken, state);
  }
});

test("a dead screen and the adoption screen take nothing at all", () => {
  for (const state of [S.Dead, S.Adopt, S.Boot]) {
    assert.deepEqual(
      acceptsOf(petIn(state)),
      { tap: false, swipe: false, rub: false, shake: false, blow: false },
      state,
    );
  }
});

test("a full plate takes no fourth snack", () => {
  const m = petIn(S.Feed);
  const env = { mic: 0, shaking: false, timeScale: 1 };
  const tap: HardwareInputEvent = { type: "tap", x: MID, y: MID };
  assert.equal(acceptsOf(m).tap, true);
  // FEED starts with one snack in the air; two taps fill the plate.
  step(m, T.TICK_MS, [tap], env, []);
  step(m, T.TICK_MS, [tap], env, []);
  assert.equal(m.snacks.includes(-1), false);
  assert.equal(acceptsOf(m).tap, false);

  const before = JSON.stringify(m.snacks);
  const out: Effect[] = [];
  onInputOnly(m, tap, out);
  assert.equal(JSON.stringify(m.snacks), before);
  assert.deepEqual(out, []);
});

// What the engine's tests share: a pet in a state, a run of ticks at the
// real rate, and the touches a hand makes. Not a test file itself.

import assert from "node:assert/strict";

import { EXAMPLES } from "./looks.ts";
import { createModel } from "./model.ts";
import { adopt, enter, step } from "./petFsm.ts";
import { TICK_MS } from "./tuning.ts";
import {
  PetState,
  type Effect,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
} from "./types.ts";

export const LOOK = EXAMPLES[0]!.look;

export interface RunOpts {
  /** Delivered on the first tick only. */
  inputs?: HardwareInputEvent[];
  mic?: number;
  shaking?: boolean;
  timeScale?: number;
  /** Stops early once true. */
  until?: (m: PetModel) => boolean;
}

/** Steps the model for `ms` of real time (at least one tick). */
export function run(m: PetModel, ms: number, o: RunOpts = {}): Effect[] {
  const out: Effect[] = [];
  const env = {
    mic: o.mic ?? 0,
    shaking: o.shaking ?? false,
    timeScale: o.timeScale ?? 1,
  };
  let inputs = o.inputs ?? [];
  for (let t = 0; t < ms || t === 0; t += TICK_MS) {
    step(m, TICK_MS, inputs, env, out);
    inputs = [];
    if (o.until?.(m)) break;
  }
  return out;
}

/** An adopted pet in `state`, on the charger, with no gag about to start. */
export function pet(state: PetStateId = PetState.Idle, seed = 1): PetModel {
  const m = createModel(seed);
  adopt(m, "MIRA", LOOK, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

/**
 * The state as a plain read: an assert narrows `m.state` to one literal for
 * the rest of a test, and the type checker cannot see run() change it.
 */
export const stateOf = (m: PetModel): PetStateId => m.state;
export const ENV = { mic: 0, shaking: false, timeScale: 1 };
export const tap = (x: number, y: number): HardwareInputEvent => ({
  type: "tap",
  x,
  y,
});
export const swipe = (s: -1 | 1): HardwareInputEvent => ({
  type: "swipe",
  step: s,
});
export const rub: HardwareInputEvent = { type: "rub", x: 40, y: 10 };
export const near = (a: number, b: number, eps = 0.05): void =>
  assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

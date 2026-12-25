// What the limbs do in each pose: which arm drawing each side takes, and
// how far each leg is moved, for both frames of a cycle. Standing and
// seated bodies have their own tables, so a wheelchair user has a pose of
// their own for everything a standing pet does.

import type { Part, PoseId } from "../types.ts";
import * as LIMBS from "./limbs.ts";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Sleeve = "short" | "long";

interface Arm {
  readonly short: Part;
  readonly long: Part;
  /** The middle of the hand, from the head's corner, on the slim build. */
  readonly hand: Point;
}

/** Every arm drawing: the arm on the screen's right. */
export const ARMS = {
  down: {
    short: LIMBS.ARM_DOWN_SHORT,
    long: LIMBS.ARM_DOWN_LONG,
    hand: { x: 34, y: 40 },
  },
  up: {
    short: LIMBS.ARM_UP_SHORT,
    long: LIMBS.ARM_UP_LONG,
    hand: { x: 46, y: 23 },
  },
  hold: {
    short: LIMBS.ARM_HOLD_SHORT,
    long: LIMBS.ARM_HOLD_LONG,
    hand: { x: 40, y: 35 },
  },
  swing: {
    short: LIMBS.ARM_SWING_SHORT,
    long: LIMBS.ARM_SWING_LONG,
    hand: { x: 36, y: 38 },
  },
  back: {
    short: LIMBS.ARM_BACK_SHORT,
    long: LIMBS.ARM_BACK_LONG,
    hand: { x: 32, y: 41 },
  },
  side: {
    short: LIMBS.ARM_SIDE_SHORT,
    long: LIMBS.ARM_SIDE_LONG,
    hand: { x: 41, y: 31 },
  },
  hip: {
    short: LIMBS.ARM_HIP_SHORT,
    long: LIMBS.ARM_HIP_LONG,
    hand: { x: 31, y: 40 },
  },
  rim: {
    short: LIMBS.ARM_RIM_SHORT,
    long: LIMBS.ARM_RIM_LONG,
    hand: { x: 39, y: 34 },
  },
  push: {
    short: LIMBS.ARM_PUSH_SHORT,
    long: LIMBS.ARM_PUSH_LONG,
    hand: { x: 40, y: 38 },
  },
  dangle: {
    short: LIMBS.ARM_DANGLE_SHORT,
    long: LIMBS.ARM_DANGLE_LONG,
    hand: { x: 44, y: 39 },
  },
  flop: {
    short: LIMBS.ARM_FLOP_SHORT,
    long: LIMBS.ARM_FLOP_LONG,
    hand: { x: 40, y: 27 },
  },
} as const satisfies Record<string, Arm>;
export type ArmId = keyof typeof ARMS;

/** [screen left, screen right]. */
type Both<T> = readonly [T, T];
/** One entry per frame of a cycle. */
type Frames<T> = readonly [T, T];
const still = <T>(a: T): Frames<T> => [a, a];

/**
 * Arms of a standing pet. A lying one keeps them at its sides: draw/pet.ts
 * lays the body down and sets the head upright at its shoulders.
 */
export const STAND_ARMS: Readonly<Record<PoseId, Frames<Both<ArmId>>>> = {
  stand: still(["down", "down"]),
  cheer: still(["up", "up"]),
  hold: still(["down", "hold"]),
  walk: [
    ["swing", "back"],
    ["back", "swing"],
  ],
  dance: [
    ["up", "hip"],
    ["hip", "up"],
  ],
  lie: still(["down", "down"]),
};

/**
 * Arms of a wheelchair user: hands on the rims at rest, a push for each
 * turn of the wheels, one arm up and one out to dance, and a flop back in
 * the chair with both arms hanging over the wheels in place of lying down.
 */
export const CHAIR_ARMS: Readonly<Record<PoseId, Frames<Both<ArmId>>>> = {
  stand: still(["rim", "rim"]),
  cheer: still(["up", "up"]),
  hold: still(["rim", "hold"]),
  walk: [
    ["rim", "rim"],
    ["push", "push"],
  ],
  dance: [
    ["up", "side"],
    ["side", "up"],
  ],
  lie: still(["dangle", "dangle"]),
};

const O: Point = { x: 0, y: 0 };
const at = (x: number, y: number): Point => ({ x, y });

/** How far each leg of a standing pet is moved from its place. */
export const STEPS: Readonly<Record<PoseId, Frames<Both<Point>>>> = {
  stand: still([O, O]),
  cheer: still([at(-1, 0), at(1, 0)]),
  hold: still([O, O]),
  walk: [
    [at(0, -2), O],
    [O, at(0, -2)],
  ],
  dance: [
    [O, at(3, -2)],
    [at(-3, -2), O],
  ],
  lie: still([O, O]),
};

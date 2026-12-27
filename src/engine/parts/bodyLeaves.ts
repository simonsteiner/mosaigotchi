// The plant's leaves in each pose, one a side: they do what arms do, on
// foot and in a wheelchair alike.

import type { Part, PoseId } from "../types.ts";
import { flipped } from "./bodyOps.ts";
import type { Point } from "./bodyPose.ts";
import * as PLANT from "./bodyPlant.ts";

interface Leaf {
  readonly sides: readonly [Part, Part];
  /** The tip, from the head's corner. */
  readonly tip: Point;
}

const leaf = (p: Part, x: number, y: number): Leaf => ({
  sides: [flipped(p), p],
  tip: { x, y },
});

const LEAVES = {
  down: leaf(PLANT.LEAF_DOWN, 43, 37),
  up: leaf(PLANT.LEAF_UP, 45, 23),
  out: leaf(PLANT.LEAF_OUT, 45, 31),
  wave: leaf(PLANT.LEAF_WAVE, 45, 27),
  flop: leaf(PLANT.LEAF_FLOP, 38, 41),
} as const;
type LeafId = keyof typeof LEAVES;

type Pair = readonly [LeafId, LeafId];
const POSES: Readonly<Record<PoseId, readonly [Pair, Pair]>> = {
  stand: [
    ["down", "down"],
    ["down", "down"],
  ],
  cheer: [
    ["up", "up"],
    ["up", "up"],
  ],
  hold: [
    ["down", "out"],
    ["down", "out"],
  ],
  walk: [
    ["wave", "down"],
    ["down", "wave"],
  ],
  dance: [
    ["up", "flop"],
    ["flop", "up"],
  ],
  lie: [
    ["flop", "flop"],
    ["flop", "flop"],
  ],
};

/** A plant's two leaves in a pose, and the tip that holds things. */
export function leavesOf(
  pose: PoseId,
  frame: 0 | 1,
): { readonly left: Part; readonly right: Part; readonly tip: Point } {
  const [left, right] = POSES[pose][frame];
  return {
    left: LEAVES[left].sides[0],
    right: LEAVES[right].sides[1],
    tip: LEAVES[right].tip,
  };
}

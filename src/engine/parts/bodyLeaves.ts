// The plant's body in each pose: the pot and one leaf a side. The leaves
// do what arms do; the pot rocks from side to side for a step.

import type { Part, PoseId } from "../types.ts";
import type { BodyLayers } from "./bodies.ts";
import { flipped, moved } from "./bodyOps.ts";
import * as PLANT from "./bodyPlant.ts";

interface Leaf {
  readonly sides: readonly [Part, Part];
  /** The tip, from the head's corner. */
  readonly tip: { readonly x: number; readonly y: number };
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

/** The plant's parts in draw order: see bodyLayers. */
export function leafLayers(pose: PoseId, frame: 0 | 1): BodyLayers {
  const [left, right] = POSES[pose][frame];
  const rock = pose === "walk" || pose === "dance" ? (frame === 0 ? -1 : 1) : 0;
  return {
    back: [],
    front: [
      moved(PLANT.POT, rock, 0),
      LEAVES[left].sides[0],
      LEAVES[right].sides[1],
    ],
    hand: LEAVES[right].tip,
    turn: pose === "lie",
  };
}

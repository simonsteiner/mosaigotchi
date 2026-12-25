// A 32 bit pseudo random generator (mulberry32) whose whole state is one
// number in the model, so runs are repeatable in tests and on the device.

import type { PetModel } from "./types.ts";

/** Advances the model's seed and returns a float in [0, 1). */
export function rand(m: Pick<PetModel, "seed">): number {
  m.seed = (m.seed + 0x6d2b79f5) >>> 0;
  let t = m.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** An integer in [0, n). */
export function randInt(m: Pick<PetModel, "seed">, n: number): number {
  return Math.floor(rand(m) * n);
}

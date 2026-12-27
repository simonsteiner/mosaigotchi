// Sprites are authored as ASCII art, one character per pixel, and parsed
// once at load into the compact pixel codes the blitter reads. The same
// arrays are what hal/cExporter.ts writes out as a C header. One legend
// serves the pet's parts (parts/*.ts) and the props (props.ts).

import { PX, type Part, type SpriteFrame } from "./types.ts";

/**
 * Character to pixel code. "." is see-through, "e" is ink (an off pixel
 * that still covers what is under it). A slot has three letters: its rim
 * light, its flat fill and its shade band.
 */
export const LEGEND: Readonly<Record<string, number>> = {
  ".": PX.Clear,
  // Fixed palette colours.
  e: 0, // off (ink)
  w: 1, // white
  C: 2, // skin chain, lightest
  D: 3,
  E: 4,
  F: 5,
  I: 6,
  J: 7,
  O: 8,
  Q: 9, // skin chain, deepest
  K: 10, // dusk
  k: 11, // slate
  d: 12, // night
  g: 13, // silver
  G: 14, // grey
  N: 15, // cream
  n: 16, // yellow
  o: 17, // orange
  r: 18, // red
  R: 19, // crimson
  M: 20, // foam
  m: 21, // mint
  c: 22, // teal
  B: 23, // sky
  b: 24, // blue
  u: 25, // navy
  V: 26, // lilac
  v: 27, // violet
  U: 28, // plum
  P: 29, // rose
  p: 30, // pink
  f: 31, // green
  // Slots: rim light, flat fill, shade band.
  S: PX.Skin,
  s: PX.Skin + 1,
  z: PX.Skin + 2,
  H: PX.Hair, // hair, fur, leaves
  h: PX.Hair + 1,
  j: PX.Hair + 2,
  T: PX.Top,
  t: PX.Top + 1,
  y: PX.Top + 2,
  L: PX.Legs,
  l: PX.Legs + 1,
  q: PX.Legs + 2,
  A: PX.Accent, // headwear
  a: PX.Accent + 1,
  i: PX.Accent + 2,
  "1": PX.Gear, // glasses, hearing device, wheel rims, beads
  "2": PX.Gear + 1,
  "3": PX.Gear + 2,
  X: PX.Tone, // a cat's muzzle, belly and paws, a plant's pot
  Y: PX.Tone + 1,
  Z: PX.Tone + 2,
  // Colours of the look and the soft shadow.
  "#": PX.Line,
  "*": PX.Blush,
  "@": PX.Iris,
  "%": PX.Shade,
  x: PX.Patch,
};

/** Parses a block of equally long rows; blank lines and indent are dropped. */
export function sprite(art: string): SpriteFrame {
  const rows = art
    .split("\n")
    .map((r) => r.trim())
    .filter((r) => r.length > 0);
  const w = rows[0]?.length ?? 0;
  const data = new Uint8Array(w * rows.length);
  rows.forEach((row, y) => {
    if (row.length !== w) {
      throw new Error(`sprite row ${y} is ${row.length} wide, not ${w}`);
    }
    [...row].forEach((ch, x) => {
      const code = LEGEND[ch];
      if (code === undefined) throw new Error(`unknown sprite pixel "${ch}"`);
      data[y * w + x] = code;
    });
  });
  return { w, h: rows.length, data };
}

/**
 * A sprite placed relative to the top left corner of the head, so any hair
 * fits any head and any body.
 */
export function part(x: number, y: number, art: string): Part {
  return { x, y, ...sprite(art) };
}

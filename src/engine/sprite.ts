// Sprites are authored as ASCII art, one character per pixel, and parsed
// once at load into the compact pixel codes the blitter reads. The same
// arrays are what hal/cExporter.ts writes out as a C header.

import { PX, type SpriteFrame } from "./types.ts";

/** Character to pixel code. "." is see-through; "e" is ink (pixel off). */
const LEGEND: Readonly<Record<string, number>> = {
  ".": PX.Clear,
  s: PX.Skin,
  h: PX.Hair,
  t: PX.Top,
  l: PX.Legs,
  e: 0,
  w: 1,
  g: 2,
  d: 3,
  r: 4,
  o: 5,
  y: 6,
  n: 7,
  m: 8,
  b: 9,
  i: 10,
  v: 11,
  p: 12,
  c: 13,
  a: 14,
  u: 15,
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

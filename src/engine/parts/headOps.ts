// What heads.ts does to a drawn part to fit it to another head: a cat has
// its ears on top and a plant has none, a hat cuts the hair off at its
// rim. Each returns a new part and leaves the drawn one alone.

import { PX, type Part } from "../types.ts";

/** The rows of a part from row `row` of the head down; null when none. */
export function below(p: Part | undefined, row: number): Part | null {
  if (!p) return null;
  const cut = row - p.y;
  if (cut <= 0) return p;
  if (cut >= p.h) return null;
  return {
    x: p.x,
    y: row,
    w: p.w,
    h: p.h - cut,
    data: p.data.subarray(cut * p.w),
  };
}

/** The part moved by (dx, dy). */
export function shifted(p: Part, dx: number, dy: number): Part {
  return { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h, data: p.data };
}

/** Columns x0 to x1 of a part (inclusive, from its own left edge). */
function columns(p: Part, x0: number, x1: number): Part {
  const w = x1 - x0 + 1;
  const data = new Uint8Array(w * p.h);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < w; x++) {
      data[y * w + x] = p.data[y * p.w + x0 + x] ?? PX.Clear;
    }
  }
  return { x: p.x + x0, y: p.y, w, h: p.h, data };
}

/** The part without its `n` outermost columns on each side. */
export function trimmed(p: Part, n: number): Part {
  return columns(p, n, p.w - 1 - n);
}

/**
 * A part with a piece on each ear, as two parts: each half moved `d`
 * columns towards the middle of the head and `dy` rows down.
 */
export function pinched(p: Part, d: number, dy: number): Part[] {
  const mid = Math.floor(p.w / 2);
  return [
    shifted(columns(p, 0, mid - 1), d, dy),
    shifted(columns(p, mid, p.w - 1), -d, dy),
  ];
}

/** The part as a soft shadow: every drawn pixel darkens what is under it. */
export function shaded(p: Part): Part {
  const data = p.data.map((c) => (c === PX.Clear ? PX.Clear : PX.Shade));
  return { x: p.x, y: p.y, w: p.w, h: p.h, data };
}

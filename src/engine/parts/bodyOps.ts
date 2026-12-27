// What bodies.ts does to a drawn part to get the parts nobody has to draw
// twice: the arm of the other side, an outfit on each build and each pot,
// a cat's fur.
// Each returns a new part; all of them run once, when bodies.ts loads.

import { DARKER } from "../palette.ts";
import { PX, SLOT_BASE, SLOT_END, type Part } from "../types.ts";

/** The head's centre line lies between columns 18 and 19. */
const MIRROR = 38;

/** The part moved by (dx, dy). */
export function moved(p: Part, dx: number, dy: number): Part {
  if (dx === 0 && dy === 0) return p;
  return { x: p.x + dx, y: p.y + dy, w: p.w, h: p.h, data: p.data };
}

/** The part mirrored about the head's centre line, for the other side. */
export function flipped(p: Part): Part {
  const data = new Uint8Array(p.data.length);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      data[y * p.w + x] = p.data[y * p.w + (p.w - 1 - x)] ?? PX.Clear;
    }
  }
  return { x: MIRROR - p.x - p.w, y: p.y, w: p.w, h: p.h, data };
}

/** The part with one slot's three codes swapped for another's. */
export function recoloured(p: Part, from: number, to: number): Part {
  const data = p.data.map((c) =>
    c >= from && c < from + 3 ? c - from + to : c,
  );
  return { x: p.x, y: p.y, w: p.w, h: p.h, data };
}

/** Rows y0 to y1 of a part (inclusive, from the head's corner). */
export function rowsOf(p: Part, y0: number, y1: number): Part {
  const from = Math.max(0, y0 - p.y);
  const to = Math.min(p.h, y1 - p.y + 1);
  const data = p.data.slice(from * p.w, to * p.w);
  return { x: p.x, y: p.y + from, w: p.w, h: to - from, data };
}

/** Which of its slot's three steps a code is; a fixed colour counts as fill. */
function stepOf(code: number): number {
  return code >= SLOT_BASE && code < SLOT_END ? (code - SLOT_BASE) % 3 : 1;
}

/**
 * `base` wearing `over`: the base's shape, with the pixels `over` draws
 * on it. Where the base is in its shade band the worn pixel is a step
 * darker too, so the band runs on through the pattern.
 */
export function dressed(base: Part, over: Part): Part {
  const data = base.data.slice();
  for (let y = 0; y < base.h; y++) {
    for (let x = 0; x < base.w; x++) {
      const i = y * base.w + x;
      const under = data[i] ?? PX.Clear;
      const ox = base.x + x - over.x;
      const oy = base.y + y - over.y;
      if (under === PX.Clear || ox < 0 || oy < 0 || ox >= over.w) continue;
      const code = over.data[oy * over.w + ox] ?? PX.Clear;
      if (oy >= over.h || code === PX.Clear) continue;
      if (stepOf(under) < 2) data[i] = code;
      else if (code < SLOT_BASE) data[i] = DARKER[code] ?? code;
      else if (code >= SLOT_END) data[i] = code;
      else data[i] = stepOf(code) < 2 ? code + 1 : code;
    }
  }
  return { x: base.x, y: base.y, w: base.w, h: base.h, data };
}

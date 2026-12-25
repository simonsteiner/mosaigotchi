// Offscreen images: where a pet's parts are stacked into one sticker
// before it goes onto the screen. A value is a palette index (0 to 31) or
// PX.Clear for see-through. Pure pixel pushing: no text, no file formats.

import { DARKER, type Paint } from "./palette.ts";
import {
  PX,
  SLOT_BASE,
  SLOT_END,
  type Part,
  type SpriteFrame,
} from "./types.ts";

export interface Img {
  readonly w: number;
  readonly h: number;
  /** Row-major palette indices or PX.Clear, w * h long. */
  readonly data: Uint8Array;
}

export interface Box {
  x0: number;
  y0: number;
  /** Inclusive; x1 < x0 when nothing is drawn. */
  x1: number;
  y1: number;
}

export function createImg(w: number, h: number, fill: number = PX.Clear): Img {
  return { w, h, data: new Uint8Array(w * h).fill(fill) };
}

export function getPx(img: Img, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return PX.Clear;
  return img.data[y * img.w + x] ?? PX.Clear;
}

export function setPx(img: Img, x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  img.data[y * img.w + x] = c;
}

/**
 * The palette index a sprite pixel code stands for, or -1 for "draw
 * nothing". `under` is what is already there (PX.Clear when nothing is):
 * a Shade pixel darkens it and never lights an empty pixel. Without a
 * paint, slots draw white, Line ink, Blush pink, Iris brown and Patch the
 * lightest skin.
 */
export function colourOf(
  code: number,
  paint: Paint | undefined,
  under: number,
): number {
  if (code < SLOT_BASE) return code;
  if (code < SLOT_END) {
    const s = code - SLOT_BASE;
    return paint?.ramps[Math.floor(s / 3)]?.[s % 3] ?? 1;
  }
  if (code === PX.Line) return paint?.line ?? 0;
  if (code === PX.Blush) return paint?.blush ?? 30;
  if (code === PX.Iris) return paint?.iris ?? 8;
  if (code === PX.Patch) return paint?.patch ?? 2;
  if (code === PX.Shade && under !== PX.Clear) return DARKER[under & 31] ?? -1;
  return -1;
}

/**
 * What a sprite pixel becomes when a rim light falls on it: one step up
 * its own ramp. A slot's rim band is already the top of its ramp and
 * stays; so does every fixed colour, so the light never jumps to white.
 */
function lifted(code: number, c: number, paint: Paint | undefined): number {
  if (code < SLOT_BASE || code >= SLOT_END) return c;
  const s = code - SLOT_BASE;
  const band = s % 3;
  if (band === 0) return c;
  return paint?.ramps[Math.floor(s / 3)]?.[band - 1] ?? c;
}

/**
 * Draws a sprite with its top left corner at (x, y). `lift` is a second
 * image of the same size that keeps, for every pixel drawn, the colour a
 * rim light would give it (see rimLight). With `turnH` the sprite lands
 * a quarter turn clockwise, as if drawn on a layer `turnH` rows high that
 * was then turned: the layer's top edge becomes the image's right edge.
 */
export function drawSprite(
  img: Img,
  s: SpriteFrame,
  x: number,
  y: number,
  paint?: Paint,
  lift?: Img,
  turnH?: number,
): void {
  for (let j = 0; j < s.h; j++) {
    for (let i = 0; i < s.w; i++) {
      const code = s.data[j * s.w + i] ?? PX.Clear;
      if (code === PX.Clear) continue;
      const px = turnH === undefined ? x + i : turnH - 1 - (y + j);
      const py = turnH === undefined ? y + j : x + i;
      const under = getPx(img, px, py);
      const c = colourOf(code, paint, under);
      if (c < 0) continue;
      setPx(img, px, py, c);
      if (!lift) continue;
      // A shaded pixel lit again is the pixel as it was.
      const up = code === PX.Shade ? under : lifted(code, c, paint);
      setPx(lift, px, py, up);
    }
  }
}

/** Draws a part where it belongs on a head whose corner is at (hx, hy). */
export function drawPart(
  img: Img,
  p: Part,
  hx: number,
  hy: number,
  paint?: Paint,
  lift?: Img,
  turnH?: number,
): void {
  drawSprite(img, p, hx + p.x, hy + p.y, paint, lift, turnH);
}

/**
 * The rim light: every drawn pixel on the lit edge of the silhouette (its
 * left or upper neighbour is empty) takes its colour from `lift`. Run it
 * on the flattened image, so it is right for any mix of parts.
 */
export function rimLight(img: Img, lift: Img): void {
  // In place: a lit pixel stays drawn, so no neighbour's answer changes.
  const src = img.data;
  const open = (x: number, y: number): boolean =>
    x < 0 || y < 0 || (src[y * img.w + x] ?? PX.Clear) === PX.Clear;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const o = y * img.w + x;
      if (src[o] === PX.Clear) continue;
      if (!open(x - 1, y) && !open(x, y - 1)) continue;
      const up = lift.data[o] ?? PX.Clear;
      if (up !== PX.Clear) img.data[o] = up;
    }
  }
}

/** A pixel marked for a second pass; never a palette index or a code. */
const MARK = 254;

/**
 * The die-cut edge of a sticker: one pixel of `edge` round the shape (four
 * neighbours, so corners stay soft). Needs a clear margin of one pixel.
 */
export function sticker(img: Img, edge: number): void {
  // In place, in two passes: the edge is first marked with a code no
  // sprite uses, so a fresh edge pixel never grows an edge of its own.
  const d = img.data;
  const drawn = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) return false;
    const c = d[y * img.w + x];
    return c !== PX.Clear && c !== MARK;
  };
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (d[y * img.w + x] !== PX.Clear) continue;
      const near =
        drawn(x - 1, y) ||
        drawn(x + 1, y) ||
        drawn(x, y - 1) ||
        drawn(x, y + 1);
      if (near) d[y * img.w + x] = MARK;
    }
  }
  for (let o = 0; o < d.length; o++) if (d[o] === MARK) d[o] = edge;
}

/**
 * An image of w x h over `data`, cleared: how a scene reuses one buffer
 * that was allocated once for pictures of different sizes.
 */
export function imgOn(data: Uint8Array, w: number, h: number): Img {
  const view = data.subarray(0, w * h);
  view.fill(PX.Clear);
  return { w, h, data: view };
}

/**
 * Doubles an image and smooths its stairs (the Scale2x rule). `into` is a
 * buffer of at least four times the pixels to use in place of a new one.
 */
export function scale2x(src: Img, into?: Uint8Array): Img {
  const out = into
    ? imgOn(into, src.w * 2, src.h * 2)
    : createImg(src.w * 2, src.h * 2);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const p = getPx(src, x, y);
      const a = getPx(src, x, y - 1);
      const b = getPx(src, x + 1, y);
      const c = getPx(src, x - 1, y);
      const d = getPx(src, x, y + 1);
      const o = y * 2 * out.w + x * 2;
      out.data[o] = c === a && c !== d && a !== b ? a : p;
      out.data[o + 1] = a === b && a !== c && b !== d ? b : p;
      out.data[o + out.w] = d === c && d !== b && c !== a ? c : p;
      out.data[o + out.w + 1] = b === d && b !== a && d !== c ? d : p;
    }
  }
  return out;
}

/**
 * An image at half size: each pixel is the commonest colour of its 2 x 2
 * block (the first one on a tie), clear when the block is mostly empty.
 */
export function half(src: Img, into?: Uint8Array): Img {
  const w = Math.ceil(src.w / 2);
  const h = Math.ceil(src.h / 2);
  const out = into ? imgOn(into, w, h) : createImg(w, h);
  const seen: number[] = [];
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      seen.length = 0;
      for (let k = 0; k < 4; k++) {
        const c = getPx(src, x * 2 + (k & 1), y * 2 + (k >> 1));
        if (c !== PX.Clear) seen.push(c);
      }
      if (seen.length < 2) continue;
      let best = seen[0] ?? 0;
      let most = 0;
      for (const c of seen) {
        const n = seen.filter((d) => d === c).length;
        if (n > most) {
          best = c;
          most = n;
        }
      }
      setPx(out, x, y, best);
    }
  }
  return out;
}

/** A quarter turn clockwise: the top edge becomes the right edge. */
export function turn(src: Img, into?: Uint8Array): Img {
  const out = into ? imgOn(into, src.h, src.w) : createImg(src.h, src.w);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      out.data[x * out.w + (src.h - 1 - y)] = src.data[y * src.w + x] ?? 0;
    }
  }
  return out;
}

/** Smallest box holding every drawn pixel. */
export function bounds(img: Img): Box {
  const box: Box = { x0: img.w, y0: img.h, x1: -1, y1: -1 };
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.data[y * img.w + x] === PX.Clear) continue;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    }
  }
  return box;
}

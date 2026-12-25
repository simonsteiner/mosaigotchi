// The framebuffer: 48 x 48 palette indices, and the few drawing primitives
// every scene is built from. On the device this is the buffer the display
// driver pushes out; here hal/display.ts paints it onto a canvas.

import {
  BIG_H,
  BIG_W,
  SMALL_H,
  SMALL_W,
  bigRows,
  smallRows,
  textWidth,
} from "./font.ts";
import {
  PX,
  SCREEN,
  type ColorIndex,
  type Look,
  type SpriteFrame,
} from "./types.ts";

export type FrameBuffer = Uint8Array;

export function createFb(): FrameBuffer {
  return new Uint8Array(SCREEN * SCREEN);
}

export function clear(fb: FrameBuffer): void {
  fb.fill(0);
}

export function pset(fb: FrameBuffer, x: number, y: number, c: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= SCREEN || y >= SCREEN) return;
  fb[y * SCREEN + x] = c & 15;
}

export function rect(
  fb: FrameBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  c: ColorIndex,
): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) pset(fb, x + i, y + j, c);
  }
}

/** A one pixel outline. */
export function frame(
  fb: FrameBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  c: ColorIndex,
): void {
  rect(fb, x, y, w, 1, c);
  rect(fb, x, y + h - 1, w, 1, c);
  rect(fb, x, y, 1, h, c);
  rect(fb, x + w - 1, y, 1, h, c);
}

export interface BlitOptions {
  flipX?: boolean;
  /** Quarter turns clockwise. */
  rot?: number;
  /** Integer zoom. */
  scale?: number;
  /** Colours for the look slots (skin, hair, top, legs). */
  look?: Look;
  /** Draws every set pixel in this one colour. */
  tint?: ColorIndex;
}

function resolve(code: number, o: BlitOptions): number {
  if (code === PX.Clear) return -1;
  if (o.tint !== undefined) return o.tint;
  if (code < 16) return code;
  const look = o.look;
  if (!look) return 1;
  if (code === PX.Skin) return look.skin;
  if (code === PX.Hair) return look.hair;
  if (code === PX.Top) return look.top;
  return look.legs;
}

/** Draws a sprite with its top left corner at (x, y). */
export function blit(
  fb: FrameBuffer,
  s: SpriteFrame,
  x: number,
  y: number,
  o: BlitOptions = {},
): void {
  const rot = (((o.rot ?? 0) % 4) + 4) % 4;
  const scale = o.scale ?? 1;
  for (let sy = 0; sy < s.h; sy++) {
    for (let sx = 0; sx < s.w; sx++) {
      const c = resolve(s.data[sy * s.w + sx] ?? PX.Clear, o);
      if (c < 0) continue;
      const fx = o.flipX ? s.w - 1 - sx : sx;
      let dx = fx;
      let dy = sy;
      if (rot === 1) {
        dx = s.h - 1 - sy;
        dy = fx;
      } else if (rot === 2) {
        dx = s.w - 1 - fx;
        dy = s.h - 1 - sy;
      } else if (rot === 3) {
        dx = sy;
        dy = s.w - 1 - fx;
      }
      if (scale === 1) {
        pset(fb, x + dx, y + dy, c);
      } else {
        rect(fb, x + dx * scale, y + dy * scale, scale, scale, c as ColorIndex);
      }
    }
  }
}

function glyphs(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
  w: number,
  h: number,
  rowsOf: (ch: string) => number[],
): void {
  let cx = x;
  for (const ch of text) {
    const rows = rowsOf(ch);
    for (let j = 0; j < h; j++) {
      const bits = rows[j] ?? 0;
      for (let i = 0; i < w; i++) {
        if (bits & (1 << (w - 1 - i))) pset(fb, cx + i, y + j, c);
      }
    }
    cx += w + 1;
  }
}

/** 5 x 7 text, top left at (x, y). */
export function textBig(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  glyphs(fb, text, x, y, c, BIG_W, BIG_H, bigRows);
}

/** 3 x 5 text, top left at (x, y). */
export function textSmall(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  glyphs(fb, text, x, y, c, SMALL_W, SMALL_H, smallRows);
}

/** Lines of text centred on the screen (or on `cx`), from row y down. */
export function textLines(
  fb: FrameBuffer,
  lines: readonly string[],
  y: number,
  c: ColorIndex,
  big: boolean,
  cx: number = SCREEN / 2,
): number {
  const w = big ? BIG_W : SMALL_W;
  const step = (big ? BIG_H : SMALL_H) + (big ? 2 : 1);
  for (const line of lines) {
    const x = Math.round(cx - textWidth(line, w) / 2);
    if (big) textBig(fb, line, x, y, c);
    else textSmall(fb, line, x, y, c);
    y += step;
  }
  return y;
}

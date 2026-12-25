// The framebuffer: 80 x 80 palette indices, and the few drawing primitives
// every scene is built from. On the device this is the buffer the display
// driver pushes out; here hal/display.ts paints it onto a canvas.

import {
  BIG_H,
  BIG_W,
  BOLD_W,
  SMALL_H,
  SMALL_W,
  bigRows,
  boldRows,
  smallRows,
  textWidth,
} from "./font.ts";
import { DISPLAY_H, DISPLAY_W, displayRows } from "./fontDisplay.ts";
import { colourOf, type Img } from "./img.ts";
import type { Paint } from "./palette.ts";
import { PX, SCREEN, type ColorIndex, type SpriteFrame } from "./types.ts";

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
  fb[y * SCREEN + x] = c & 31;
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

export interface BlitOptions {
  flipX?: boolean;
  /** Quarter turns clockwise. */
  rot?: number;
  /** Integer zoom. */
  scale?: number;
  /** Colours for the slot, Line, Blush and Iris codes (palette paintOf). */
  paint?: Paint;
  /** Draws every set pixel in this one colour. */
  tint?: ColorIndex;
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
      const code = s.data[sy * s.w + sx] ?? PX.Clear;
      if (code === PX.Clear) continue;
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
      const px = Math.round(x + dx * scale);
      const py = Math.round(y + dy * scale);
      // A soft shadow darkens what the frame already holds there.
      const inside = px >= 0 && py >= 0 && px < SCREEN && py < SCREEN;
      const under = inside ? (fb[py * SCREEN + px] ?? 0) : PX.Clear;
      let c = colourOf(code, o.paint, under);
      if (c < 0) continue;
      if (o.tint !== undefined && code !== PX.Shade) c = o.tint;
      if (scale === 1) pset(fb, px, py, c);
      else rect(fb, px, py, scale, scale, c);
    }
  }
}

/** A box of screen pixels: nothing is drawn outside it. */
export interface Clip {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ImgOptions {
  /** Mirrors the image about its own vertical middle. */
  flipX?: boolean;
  /**
   * Quarter turns clockwise about the image's top left corner box: the
   * turned picture's top left lands on (x, y). Not combined with scale.
   */
  rot?: number;
  clip?: Clip;
  /** Integer zoom. */
  scale?: number;
  /** Draws every set pixel in this one colour. */
  tint?: ColorIndex;
}

const FULL: Clip = { x: 0, y: 0, w: SCREEN, h: SCREEN };

/** Draws an offscreen image (img.ts) with its top left corner at (x, y). */
export function blitImg(
  fb: FrameBuffer,
  img: Img,
  x: number,
  y: number,
  o: ImgOptions = {},
): void {
  const scale = o.scale ?? 1;
  const rot = (((o.rot ?? 0) % 4) + 4) % 4;
  const clip = o.clip ?? FULL;
  x = Math.round(x);
  y = Math.round(y);
  for (let sy = 0; sy < img.h; sy++) {
    for (let sx = 0; sx < img.w; sx++) {
      const c = img.data[sy * img.w + sx] ?? PX.Clear;
      if (c === PX.Clear) continue;
      const fx = o.flipX ? img.w - 1 - sx : sx;
      let tx = fx;
      let ty = sy;
      if (rot === 1) {
        tx = img.h - 1 - sy;
        ty = fx;
      } else if (rot === 2) {
        tx = img.w - 1 - fx;
        ty = img.h - 1 - sy;
      } else if (rot === 3) {
        tx = sy;
        ty = img.w - 1 - fx;
      }
      const dx = x + tx * scale;
      const dy = y + ty * scale;
      for (let j = 0; j < scale; j++) {
        for (let i = 0; i < scale; i++) {
          const px = dx + i;
          const py = dy + j;
          if (px < clip.x || py < clip.y) continue;
          if (px >= clip.x + clip.w || py >= clip.y + clip.h) continue;
          pset(fb, px, py, o.tint ?? c);
        }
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
  rowsOf: (ch: string) => readonly number[],
  scale: number = 1,
  step: number = w + 1,
): void {
  let cx = x;
  for (const ch of text) {
    const rows = rowsOf(ch);
    for (let j = 0; j < h; j++) {
      const bits = rows[j] ?? 0;
      for (let i = 0; i < w; i++) {
        if (!(bits & (1 << (w - 1 - i)))) continue;
        if (scale === 1) pset(fb, cx + i, y + j, c);
        else rect(fb, cx + i * scale, y + j * scale, scale, scale, c);
      }
    }
    cx += step * scale;
  }
}

/** 5 x 7 text, the normal font, top left at (x, y); `scale` 2 doubles it. */
export function textBig(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
  scale: number = 1,
): void {
  glyphs(fb, text, x, y, c, BIG_W, BIG_H, bigRows, scale);
}

/** Columns one character of bold text takes: a 6 pixel glyph and a gap. */
export const BOLD_STEP = BOLD_W + 1;

/** Pixel width of a line of 5 x 7 text, normal or bold. */
export function lineWidth(text: string, bold: boolean = false): number {
  return textWidth(text, bold ? BOLD_W : BIG_W);
}

/**
 * 5 x 7 text with strokes two pixels thick (font.ts boldRows). A
 * character then takes BOLD_STEP columns.
 */
export function textBold(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  glyphs(fb, text, x, y, c, BOLD_W, BIG_H, boldRows);
}

/**
 * 8 x 12 display text (fontDisplay.ts), top left at (x, y), in one flat
 * colour: lettering here never shades from top to bottom.
 */
export function textDisplay(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  glyphs(fb, text, x, y, c, DISPLAY_W, DISPLAY_H, displayRows);
}

/** 3 x 5 text, for fine print, top left at (x, y). */
export function textSmall(
  fb: FrameBuffer,
  text: string,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  glyphs(fb, text, x, y, c, SMALL_W, SMALL_H, smallRows);
}

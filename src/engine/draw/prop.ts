// Props on screen. A prop the pet holds or stands beside is a sticker like
// the pet: it gets the same soft die-cut edge, so a red mug still reads in
// front of a red top. Icons can be doubled with their stairs smoothed.

import { EMOTES } from "../emotes.ts";
import { blitImg, type FrameBuffer } from "../fb.ts";
import { drawSprite, imgOn, scale2x, sticker, turn } from "../img.ts";
import { EDGE } from "../palette.ts";
import { PROPS } from "../props.ts";
import type { ColorIndex, SpriteFrame } from "../types.ts";

/** The longest side of any prop, with room for its edge. */
const SIDE =
  Math.max(
    ...[...Object.values(PROPS), ...Object.values(EMOTES)].map((s) =>
      Math.max(s.w, s.h),
    ),
  ) + 2;
/** Working pictures, allocated once: two to turn between, one doubled. */
const WORK: readonly Uint8Array[] = [
  new Uint8Array(SIDE * SIDE),
  new Uint8Array(SIDE * SIDE),
];
const DOUBLED: Uint8Array = new Uint8Array(SIDE * SIDE * 4);

export interface PropOptions {
  /** Twice the size, stairs smoothed. */
  big?: boolean;
  flipX?: boolean;
  /** Quarter turns clockwise. */
  rot?: number;
  /** Draws every pixel in this one colour. */
  tint?: ColorIndex;
  /** The die-cut edge; on unless false. */
  edge?: boolean;
}

/**
 * Draws a prop with the top left corner of its sprite at (x, y); the edge
 * lies one pixel outside that box. Turned, the box turns with it.
 */
export function drawProp(
  fb: FrameBuffer,
  s: SpriteFrame,
  x: number,
  y: number,
  o: PropOptions = {},
): void {
  let img = imgOn(WORK[0]!, s.w + 2, s.h + 2);
  drawSprite(img, s, 1, 1);
  const turns = (((o.rot ?? 0) % 4) + 4) % 4;
  for (let i = 0; i < turns; i++) img = turn(img, WORK[(i + 1) % 2]);
  if (o.big) img = scale2x(img, DOUBLED);
  if (o.edge !== false) sticker(img, EDGE);
  const pad = o.big ? 2 : 1;
  blitImg(fb, img, Math.round(x) - pad, Math.round(y) - pad, {
    flipX: o.flipX,
    tint: o.tint,
  });
}

// The two closer shots of a pet: the bust (chest up, behind the choice
// buttons) and the zoom (the face fills the screen). The zoom is built
// from the same parts as the small pet: everything is doubled and its
// stairs smoothed, and the face parts that have a hand-drawn double size
// version in parts/big.ts take that one, so any look and any face zooms.
// The zoom is built in buffers allocated once and kept until the look or
// the face changes.

import { blitImg, type FrameBuffer } from "../fb.ts";
import {
  colourOf,
  drawPart,
  getPx,
  imgOn,
  scale2x,
  setPx,
  type Img,
} from "../img.ts";
import { DARKER, paintOf, type Paint } from "../palette.ts";
import * as BIG from "../parts/big.ts";
import { bodyLayers } from "../parts/bodies.ts";
import * as F from "../parts/face.ts";
import * as HEADS from "../parts/head.ts";
import { HEAD_CX, HEAD_H, faceOf, headStack } from "../parts/heads.ts";
import { PX, SCREEN, type FaceId, type Look, type Part } from "../types.ts";
import {
  HEAD_X,
  HEAD_Y,
  LAYER_H,
  LAYER_W,
  petSticker,
  sameLook,
} from "./pet.ts";

/**
 * Rows of a bust from the top of the head down: the head, the shoulders
 * and the upper arms. The cut is above the hands, which rest lower.
 */
export const BUST_H = HEAD_H + 6;

/** Where the top of the head sits in a zoom, and the zoom's scale. */
export const ZOOM_TOP = 8;
export const ZOOM_SCALE = 2;

/** Columns a close-up moves left to keep a hearing device in the frame. */
const ZOOM_DEVICE_SHIFT = 11;

/**
 * The pet from the chest up: its centre line on column `cx`, the top of
 * its head on row `top` (hair and hats reach above), cut off straight
 * above row `bottom`.
 */
export function drawBust(
  fb: FrameBuffer,
  look: Look,
  face: FaceId,
  cx: number,
  top: number,
  bottom: number = Math.round(top) + BUST_H,
): void {
  const pet = petSticker(look, face, "stand");
  const y = Math.round(top) - pet.top;
  blitImg(fb, pet.img, Math.round(cx) - pet.axis, y, {
    clip: { x: 0, y: 0, w: SCREEN, h: bottom },
  });
}

/**
 * A small face part and its double size drawing. The big part's offsets
 * count from the corner of the doubled head.
 */
const BIG_OF: readonly (readonly [Part, Part])[] = [
  [F.EYES_ROUND, BIG.BIG_EYES_ROUND],
  [F.EYES_RELAXED, BIG.BIG_EYES_RELAXED],
  [F.EYES_OVAL, BIG.BIG_EYES_OVAL],
  [F.EYES_SMALL, BIG.BIG_EYES_SMALL],
  [HEADS.FACE_HAPPY, BIG.BIG_EYES_HAPPY],
  [HEADS.FACE_LOVE, BIG.BIG_EYES_LOVE],
  [HEADS.FACE_SHOCK, BIG.BIG_EYES_SHOCK],
  [F.WET, BIG.BIG_WET],
  [F.BROWS_SOFT, BIG.BIG_BROWS_SOFT],
  [F.BROWS_HIGH, BIG.BIG_BROWS_HIGH],
  [F.BROWS_SAD, BIG.BIG_BROWS_SAD],
  [F.BROWS_FLAT, BIG.BIG_BROWS_FLAT],
  [F.BROWS_SMUG, BIG.BIG_BROWS_SMUG],
  [F.MOUTH_SMILE, BIG.BIG_MOUTH_SMILE],
  [F.MOUTH_FROWN, BIG.BIG_MOUTH_FROWN],
  [F.MOUTH_GRIN, BIG.BIG_MOUTH_GRIN],
  [F.MOUTH_WAIL, BIG.BIG_MOUTH_WAIL],
  [F.MOUTH_O, BIG.BIG_MOUTH_O],
  [F.MOUTH_FLAT, BIG.BIG_MOUTH_FLAT],
];

/** In a layer of parts: "darken what is under me", kept for later. */
const SOFT = 254;

const LAYER_SIZE = LAYER_W * LAYER_H;
/** Working layers and the finished zoom: allocated once, as on the device. */
const SMALL: Uint8Array = new Uint8Array(LAYER_SIZE);
const PIECE: Uint8Array = new Uint8Array(LAYER_SIZE);
const PIECE_BIG: Uint8Array = new Uint8Array(LAYER_SIZE * 4);
const ZOOM: Uint8Array = new Uint8Array(LAYER_SIZE * 4);
let zoomed: Img | null = null;
let zoomLook: Look | null = null;
let zoomFace: FaceId | null = null;

/**
 * Parts stacked on an empty layer the size of a pet's. A soft shadow
 * that falls on nothing yet is kept as SOFT, so it can still darken the
 * picture this layer is later laid on.
 */
function layerOf(parts: readonly Part[], paint: Paint): Img {
  const img = imgOn(PIECE, LAYER_W, LAYER_H);
  for (const p of parts) {
    for (let j = 0; j < p.h; j++) {
      for (let i = 0; i < p.w; i++) {
        const code = p.data[j * p.w + i] ?? PX.Clear;
        if (code === PX.Clear) continue;
        const x = HEAD_X + p.x + i;
        const y = HEAD_Y + p.y + j;
        if (code !== PX.Shade) {
          setPx(img, x, y, colourOf(code, paint, PX.Clear));
          continue;
        }
        const under = getPx(img, x, y);
        if (under === PX.Clear) setPx(img, x, y, SOFT);
        else if (under !== SOFT) setPx(img, x, y, DARKER[under & 31] ?? under);
      }
    }
  }
  return img;
}

/** Lays a layer over a picture of the same size; SOFT darkens. */
function lay(dst: Img, src: Img): void {
  for (let o = 0; o < src.data.length; o++) {
    const c = src.data[o] ?? PX.Clear;
    if (c === PX.Clear) continue;
    const under = dst.data[o] ?? PX.Clear;
    if (c !== SOFT) dst.data[o] = c;
    else if (under !== PX.Clear) dst.data[o] = DARKER[under & 31] ?? under;
  }
}

/** Parts at double size on a picture that is already doubled. */
function layDoubled(big: Img, parts: readonly Part[], paint: Paint): void {
  if (parts.length > 0) lay(big, scale2x(layerOf(parts, paint), PIECE_BIG));
}

/**
 * The pet at double size without its die-cut edge, on a layer twice a
 * pet's. The head's corner is at (HEAD_X, HEAD_Y) times ZOOM_SCALE. The
 * picture is kept until another look or face is asked for: draw it, do
 * not change it.
 */
export function zoomImage(look: Look, face: FaceId): Img {
  if (zoomed && zoomLook && zoomFace === face && sameLook(zoomLook, look)) {
    return zoomed;
  }
  const paint = paintOf(look);
  const stack = headStack(look, null);
  const body = bodyLayers(look, "stand", 0);
  const small = imgOn(SMALL, LAYER_W, LAYER_H);
  for (const list of [body.back, stack.back, body.front, stack.under]) {
    for (const p of list) drawPart(small, p, HEAD_X, HEAD_Y, paint);
  }
  const big = scale2x(small, ZOOM);
  const f = faceOf(look, face);
  const hx = HEAD_X * ZOOM_SCALE;
  const hy = HEAD_Y * ZOOM_SCALE;
  const put = (p: Part | null): void => {
    if (!p) return;
    const drawn = BIG_OF.find((pair) => pair[0] === p)?.[1];
    if (drawn) drawPart(big, drawn, hx, hy, paint);
    else layDoubled(big, [p], paint);
  };
  put(f.cheeks);
  layDoubled(big, stack.chin, paint);
  put(f.mouth);
  put(f.eyes);
  f.over.forEach(put);
  layDoubled(big, stack.over, paint);
  put(f.brows);
  zoomed = big;
  zoomLook = { ...look };
  zoomFace = face;
  return big;
}

/**
 * The close-up: the face fills the screen, without the sticker edge. A
 * doubled head is as wide as the screen, so a look with a hearing device
 * is framed a little to the side: the device stays in the picture.
 */
export function drawZoom(fb: FrameBuffer, look: Look, face: FaceId): void {
  const shift = look.hearing !== "none" ? ZOOM_DEVICE_SHIFT : 0;
  const x = SCREEN / 2 - (HEAD_X + HEAD_CX) * ZOOM_SCALE - shift;
  blitImg(fb, zoomImage(look, face), x, ZOOM_TOP - HEAD_Y * ZOOM_SCALE);
}

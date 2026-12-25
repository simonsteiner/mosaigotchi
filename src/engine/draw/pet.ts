// The pet, as everything else draws it. A look's parts (parts/heads.ts,
// parts/bodies.ts) are stacked into one offscreen sticker with a soft
// die-cut edge, which then goes onto the screen. A pet is placed by its
// centre line and the ground row, not by a box, so any hair, build or
// wheelchair stands in the same spot. The scenes take the sticker from
// petSticker, which composes into buffers that are allocated once and
// only when the picture changed; petImage hands out a fresh picture.

import { blitImg, type FrameBuffer } from "../fb.ts";
import {
  bounds,
  drawPart,
  imgOn,
  rimLight,
  sticker,
  type Box,
  type Img,
} from "../img.ts";
import { paintOf } from "../palette.ts";
import { bodyLayers } from "../parts/bodies.ts";
import {
  HEAD_CX,
  HEAD_CY,
  HEAD_H,
  MOUTH_X,
  MOUTH_Y,
  headLayers,
} from "../parts/heads.ts";
import { PX } from "../types.ts";
import type { ColorIndex, FaceId, Look, PoseId } from "../types.ts";

/** Size of the layer a pet is composed on. */
export const LAYER_W = 112;
export const LAYER_H = 100;
const LAYER_SIZE = LAYER_W * LAYER_H;
/** Where the head's top left corner sits in the layer. */
export const HEAD_X = 37;
export const HEAD_Y = 26;
/** Columns a lying pet's head overlaps the shoulders of its body. */
const LIE_OVERLAP = 9;

export interface Point {
  x: number;
  y: number;
}

export interface PetImageOptions {
  /** Step of a two frame cycle: walk and dance. */
  frame?: 0 | 1;
  /** The die-cut edge; on unless false. */
  edge?: boolean;
  /**
   * The rim light along the lit side of the silhouette. Goes with the
   * edge unless set: a pet without its edge is flat unless asked.
   */
  rim?: boolean;
  /** Head one pixel down: the low half of a breath. */
  bob?: boolean;
}

export interface PetImage {
  img: Img;
  /** Column of the pet's centre line (the middle of the head). */
  axis: number;
  /** Row of the top of the head (hair and hats reach above it). */
  top: number;
  /** Lowest drawn row: where the pet meets the ground. */
  foot: number;
  /** The smallest box around everything drawn, hair and edge included. */
  box: Box;
  /** The middle of the face, the mouth and the free hand, in image pixels. */
  head: Point;
  mouth: Point;
  hand: Point;
}

/** The rim light's working layer; allocated once, as on the device. */
const LIT: Uint8Array = new Uint8Array(LAYER_SIZE);

/**
 * Composes one look, face and pose onto `data` (a layer's worth of
 * pixels). A lying pet rests its head on the floor, face to the viewer,
 * with its body stretched out behind it: the body is drawn a quarter turn
 * over, the head upright at its shoulders. A wheelchair user leans back
 * in the chair instead. The picture is then LAYER_H wide.
 */
function compose(
  data: Uint8Array,
  look: Look,
  face: FaceId | null,
  pose: PoseId,
  o: PetImageOptions,
): PetImage {
  const edge = o.edge !== false;
  const rim = o.rim ?? edge;
  const paint = paintOf(look);
  const head = headLayers(look, face);
  const body = bodyLayers(look, pose, o.frame ?? 0);
  const lying = body.turn;
  const img = lying
    ? imgOn(data, LAYER_H, LAYER_W)
    : imgOn(data, LAYER_W, LAYER_H);
  const lit = rim ? imgOn(LIT, img.w, img.h) : undefined;
  let hx = HEAD_X;
  let hy = HEAD_Y + (o.bob ? 1 : 0);
  let hand: Point = { x: HEAD_X + body.hand.x, y: HEAD_Y + body.hand.y };

  if (!lying) {
    for (const p of body.back) drawPart(img, p, HEAD_X, HEAD_Y, paint, lit);
    for (const p of head.back) drawPart(img, p, hx, hy, paint, lit);
    for (const p of body.front) drawPart(img, p, HEAD_X, HEAD_Y, paint, lit);
    for (const p of head.front) drawPart(img, p, hx, hy, paint, lit);
  } else {
    const parts = [...body.back, ...body.front];
    // Once to measure where the turned body lies, then in draw order.
    for (const p of parts)
      drawPart(img, p, HEAD_X, HEAD_Y, paint, lit, LAYER_H);
    const lies = bounds(img);
    img.data.fill(PX.Clear);
    lit?.data.fill(PX.Clear);
    hx = lies.x1 - LIE_OVERLAP;
    hy = lies.y1 - (HEAD_H - 1);
    for (const p of head.back) drawPart(img, p, hx, hy, paint, lit);
    for (const p of parts)
      drawPart(img, p, HEAD_X, HEAD_Y, paint, lit, LAYER_H);
    for (const p of head.front) drawPart(img, p, hx, hy, paint, lit);
    // Hair and cloth that hang past the chin end on the floor.
    img.data.fill(PX.Clear, (lies.y1 + 1) * img.w);
    hand = { x: LAYER_H - 1 - hand.y, y: hand.x };
  }

  // Lit and cut out last: the light always falls from the top left.
  if (lit) rimLight(img, lit);
  if (edge) sticker(img, paint.edge);
  const box = bounds(img);
  return {
    img,
    axis: lying ? Math.round((box.x0 + box.x1) / 2) : HEAD_X + HEAD_CX,
    top: hy,
    foot: box.y1,
    box,
    head: { x: hx + HEAD_CX, y: hy + HEAD_CY },
    mouth: { x: hx + MOUTH_X, y: hy + MOUTH_Y },
    hand,
  };
}

/**
 * One look, face and pose as a finished sticker in a picture of its own.
 * A null face leaves the face off.
 */
export function petImage(
  look: Look,
  face: FaceId | null,
  pose: PoseId,
  o: PetImageOptions = {},
): PetImage {
  return compose(new Uint8Array(LAYER_SIZE), look, face, pose, o);
}

/** One composed sticker and what it was composed from. */
interface Slot {
  readonly data: Uint8Array;
  look: Look | null;
  face: FaceId | null;
  pose: PoseId;
  frame: number;
  bob: boolean;
  edge: boolean;
  rim: boolean;
  pet: PetImage | null;
  /** When it was last asked for: the older slot is the one replaced. */
  used: number;
}

const slot = (): Slot => ({
  data: new Uint8Array(LAYER_SIZE),
  look: null,
  face: null,
  pose: "stand",
  frame: 0,
  bob: false,
  edge: true,
  rim: true,
  pet: null,
  used: 0,
});

/** Two stickers: a scene shows at most two pets (the visit). */
const SLOTS: readonly Slot[] = [slot(), slot()];
let clock = 0;

/** True when two looks pick the same option in every field. */
export function sameLook(a: Look, b: Look): boolean {
  let k: keyof Look;
  for (k in a) if (a[k] !== b[k]) return false;
  return true;
}

/**
 * The sticker of petImage, composed only when the look, face, pose, frame,
 * bob or edge differ from the last two asked for. The picture belongs to
 * the cache: draw it, do not keep or change it.
 */
export function petSticker(
  look: Look,
  face: FaceId | null,
  pose: PoseId,
  o: PetImageOptions = {},
): PetImage {
  const frame = o.frame ?? 0;
  const bob = o.bob === true;
  const edge = o.edge !== false;
  const rim = o.rim ?? edge;
  clock++;
  let old = SLOTS[0]!;
  for (const s of SLOTS) {
    if (
      s.pet &&
      s.look &&
      s.face === face &&
      s.pose === pose &&
      s.frame === frame &&
      s.bob === bob &&
      s.edge === edge &&
      s.rim === rim &&
      sameLook(s.look, look)
    ) {
      s.used = clock;
      return s.pet;
    }
    if (s.used < old.used) old = s;
  }
  old.look = { ...look };
  old.face = face;
  old.pose = pose;
  old.frame = frame;
  old.bob = bob;
  old.edge = edge;
  old.rim = rim;
  old.used = clock;
  old.pet = compose(old.data, look, face, pose, { frame, bob, edge, rim });
  return old.pet;
}

export interface PetDraw {
  /** Step of a two frame cycle: walk and dance. */
  frame?: 0 | 1;
  /** Mirrored about the centre line: the free hand is then on the left. */
  flipX?: boolean;
  /** Head one pixel down: the low half of a breath. */
  bob?: boolean;
  /** Draws the whole pet in this one colour. */
  tint?: ColorIndex;
  /** The die-cut edge and the rim light; on unless false. */
  edge?: boolean;
}

/** Where things on the drawn pet are, in screen pixels. */
export interface PetAnchors {
  /** The middle of the face. */
  headX: number;
  headY: number;
  mouthX: number;
  mouthY: number;
  /** The free hand: where a held prop goes. */
  handX: number;
  handY: number;
  /** The sticker's outermost columns and its top row, hair and hat included. */
  left: number;
  right: number;
  top: number;
}

/**
 * Draws the pet with its centre line on column `cx` and its lowest pixel
 * on row `ground`. Returns where its head, mouth and hand landed.
 */
export function drawPet(
  fb: FrameBuffer,
  look: Look,
  cx: number,
  ground: number,
  face: FaceId,
  pose: PoseId,
  o: PetDraw = {},
): PetAnchors {
  const pet = petSticker(look, face, pose, {
    frame: o.frame,
    bob: o.bob,
    edge: o.edge,
  });
  const flip = o.flipX === true;
  const last = pet.img.w - 1;
  const x = Math.round(cx) - (flip ? last - pet.axis : pet.axis);
  const y = Math.round(ground) - pet.foot;
  blitImg(fb, pet.img, x, y, { flipX: flip, tint: o.tint });
  const sx = (px: number): number => x + (flip ? last - px : px);
  return {
    headX: sx(pet.head.x),
    headY: y + pet.head.y,
    mouthX: sx(pet.mouth.x),
    mouthY: y + pet.mouth.y,
    handX: sx(pet.hand.x),
    handY: y + pet.hand.y,
    left: Math.min(sx(pet.box.x0), sx(pet.box.x1)),
    right: Math.max(sx(pet.box.x0), sx(pet.box.x1)),
    top: y + pet.box.y0,
  };
}

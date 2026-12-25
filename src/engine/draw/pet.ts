// Stacks the pet's parts into one 18 x 25 sprite, already in palette
// colours, so scenes can blit, flip and rotate it like any other sprite.

import { blit, type FrameBuffer } from "../fb.ts";
import { BEARD, BODIES, EARS, FACES, GLASSES, HAIR, HEAD } from "../sprites.ts";
import {
  PX,
  type ColorIndex,
  type FaceId,
  type Look,
  type PoseId,
  type SpriteFrame,
} from "../types.ts";

export const PET_W = 18;
export const PET_H = 25;

function colourOf(code: number, look: Look): number {
  if (code < 16 || code === PX.Clear) return code;
  if (code === PX.Skin) return look.skin;
  if (code === PX.Hair) return look.hair;
  if (code === PX.Top) return look.top;
  return look.legs;
}

function stamp(
  out: Uint8Array,
  s: SpriteFrame,
  x: number,
  y: number,
  look: Look,
): void {
  for (let j = 0; j < s.h; j++) {
    for (let i = 0; i < s.w; i++) {
      const code = s.data[j * s.w + i] ?? PX.Clear;
      const px = x + i;
      const py = y + j;
      if (code === PX.Clear || px < 0 || py < 0 || px >= PET_W || py >= PET_H) {
        continue;
      }
      out[py * PET_W + px] = colourOf(code, look);
    }
  }
}

export interface PetOptions {
  /** Head one pixel down: the low half of a breath. */
  bob?: boolean;
  /** Hair nudged sideways by this many pixels, for a ruffle. */
  ruffle?: number;
  /** Second frame of the walk cycle. */
  step?: boolean;
}

export function composePet(
  look: Look,
  face: FaceId,
  pose: PoseId,
  o: PetOptions = {},
): SpriteFrame {
  const data = new Uint8Array(PET_W * PET_H).fill(PX.Clear);
  const hy = 3 + (o.bob ? 1 : 0);
  const body =
    pose === "cheer"
      ? BODIES.cheer
      : pose === "hold"
        ? BODIES.hold
        : pose === "walk" && o.step
          ? BODIES.walk
          : BODIES.stand;
  if (look.ears) stamp(data, EARS, 0, hy - 3, look);
  stamp(data, body, 2, 14, look);
  stamp(data, HEAD, 1, hy, look);
  stamp(data, FACES[face], 3, hy + 4, look);
  if (look.beard) stamp(data, BEARD, 1, hy + 7, look);
  if (look.glasses) stamp(data, GLASSES, 1, hy + 4, look);
  if (look.hairStyle !== "none") {
    stamp(data, HAIR[look.hairStyle], (o.ruffle ?? 0) | 0, hy - 3, look);
  }
  return { w: PET_W, h: PET_H, data };
}

export interface PetDraw extends PetOptions {
  flipX?: boolean;
  /** Quarter turns clockwise; a lying pet is one turn. */
  rot?: number;
  tint?: ColorIndex;
}

/** Draws the pet with the top left of its 18 x 25 box at (x, y). */
export function drawPet(
  fb: FrameBuffer,
  look: Look,
  x: number,
  y: number,
  face: FaceId,
  pose: PoseId,
  o: PetDraw = {},
): void {
  const rot = pose === "lie" ? 1 : (o.rot ?? 0);
  blit(fb, composePet(look, face, pose, o), x, y, {
    flipX: o.flipX,
    rot,
    tint: o.tint,
  });
}

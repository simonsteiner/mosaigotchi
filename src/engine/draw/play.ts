// The scenes with something to do or to watch: feeding, the wardrobe, the
// dance floor, the trick and the earthquake. The soup game draws itself
// (activities/soup/draw.ts).

import { EMOTES } from "../emotes.ts";
import { blit, blitImg, rect, type FrameBuffer } from "../fb.ts";
import { variantRows } from "../model.ts";
import { C, COLORS, type ColorId } from "../palette.ts";
import { PROPS } from "../props.ts";
import { OUTFITS, SNACK_MOUTH_Y, SNACK_START_Y } from "../tuning.ts";
import {
  SCREEN,
  type ColorIndex,
  type FaceId,
  type Look,
  type PetModel,
} from "../types.ts";
import {
  CAPTION_ROWS,
  CAPTION_Y,
  LINE_STEP,
  METER_TONES,
  METER_X,
  METER_Y,
  captionBand,
  drawCaption,
  drawLines,
  drawMeter,
} from "./hud.ts";
import { petSticker } from "./pet.ts";
import { drawProp } from "./prop.ts";
import {
  PET_CX,
  drawFigure,
  drawShadow,
  drawStage,
  groundOf,
  propOf,
} from "./stage.ts";
import type { View } from "./view.ts";

const MID = SCREEN / 2;

/** Feeding: the snack is tossed in from the right and lands in the mouth. */
export function drawFeed(fb: FrameBuffer, m: PetModel, view: View): void {
  const [mx = 1] = METER_X;
  const [my = 20] = METER_Y;
  const tone = METER_TONES.fullness;
  drawMeter(fb, EMOTES.iconFood, mx, my, m.stats.fullness, tone, false);
  const at = drawFigure(fb, m, view);
  const s = propOf(variantRows(m, m.state)[m.variant]?.[1]);
  if (!s) return;
  for (const y of m.snacks) {
    if (y < 0) continue;
    // 1 as it leaves the hand that threw it, 0 at the mouth.
    const far = (SNACK_MOUTH_Y - y) / (SNACK_MOUTH_Y - SNACK_START_Y);
    const cx = at.mouthX + far * 38;
    const cy = at.mouthY - far * 8 - Math.sin(far * Math.PI) * 9;
    drawProp(fb, s, cx - s.w / 2, cy - s.h / 2);
  }
}

/** A swatch of the wardrobe and the gap to the next. */
const SWATCH_W = 5;
const SWATCH_GAP = 2;

/**
 * The wardrobe: the pet showing off, and the rail of colours as a row in
 * the caption's band, where no raised hand can reach it. The colour worn
 * stands a little taller and is underlined.
 */
export function drawStyle(fb: FrameBuffer, m: PetModel, view: View): void {
  drawStage(fb, m, view);
  captionBand(fb, view, 2);
  drawLines(fb, m, CAPTION_Y);
  const wide = OUTFITS.length * (SWATCH_W + SWATCH_GAP) - SWATCH_GAP;
  const x0 = Math.round(MID - wide / 2);
  const y = CAPTION_Y + LINE_STEP + 1;
  OUTFITS.forEach((id: ColorId, i) => {
    const x = x0 + i * (SWATCH_W + SWATCH_GAP);
    const worn = id === m.look.top;
    // The rim light of the colour: charcoal still shows on black.
    const c = COLORS[id][id === "charcoal" ? 0 : 1];
    rect(fb, x, worn ? y - 1 : y + 1, SWATCH_W, worn ? 5 : 3, c);
    if (worn) rect(fb, x, y + 5, SWATCH_W, 1, C.White);
  });
}

const TILE_DIM: readonly ColorIndex[] = [C.Plum, C.Navy, C.Teal, C.Crimson];
const TILE_LIT: readonly ColorIndex[] = [C.Violet, C.Blue, C.Mint, C.Pink];
/** One step of the dance, and of the floor's lights, in ms. */
const BEAT_MS = 300;

/** The dance: a floor of tiles that light up in turn under a swaying pet. */
export function drawDance(fb: FrameBuffer, m: PetModel, view: View): void {
  const beat = Math.floor(view.t / BEAT_MS);
  const floor = groundOf(m.look);
  for (let i = 0; i < 8; i++) {
    const lit = (i + beat) % 3 === 0;
    const c = (lit ? TILE_LIT : TILE_DIM)[(i + beat) % 4] ?? C.Plum;
    rect(fb, 1 + i * 10, floor - 4, 8, 6, c);
  }
  drawFigure(fb, m, view, beat % 2 === 0 ? -2 : 2);
}

/** The standing pet's picture turned by quarter turns. */
interface Turned {
  img: ReturnType<typeof petSticker>["img"];
  /** Quarter turns, 0 to 3. */
  rot: number;
  /** The box of the drawn pixels inside the turned picture. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function turned(look: Look, face: FaceId, turns: number): Turned {
  const pet = petSticker(look, face, "stand");
  const { w, h } = pet.img;
  const b = pet.box;
  const rot = ((turns % 4) + 4) % 4;
  let [x0, x1, y0, y1] = [b.x0, b.x1, b.y0, b.y1];
  if (rot === 1) [x0, x1, y0, y1] = [h - 1 - b.y1, h - 1 - b.y0, b.x0, b.x1];
  if (rot === 2) {
    [x0, x1, y0, y1] = [w - 1 - b.x1, w - 1 - b.x0, h - 1 - b.y1, h - 1 - b.y0];
  }
  if (rot === 3) [x0, x1, y0, y1] = [b.y0, b.y1, w - 1 - b.x1, w - 1 - b.x0];
  return { img: pet.img, rot, x0, x1, y0, y1 };
}

/**
 * The corner a turned picture goes to for its pet's middle to be on
 * (cx, cy) as far as the screen allows: it keeps a pixel of margin at the
 * sides and the bottom and never rises above row `top`. A pet too tall
 * for that leaves through the bottom.
 */
function held(
  t: Turned,
  cx: number,
  cy: number,
  top: number,
): { x: number; y: number } {
  const fit = (v: number, lo: number, hi: number): number =>
    Math.round(Math.max(lo, Math.min(hi, v)));
  return {
    x: fit(cx - (t.x0 + t.x1) / 2, 1 - t.x0, SCREEN - 2 - t.x1),
    y: fit(cy - (t.y0 + t.y1) / 2, top - t.y0, SCREEN - 2 - t.y1),
  };
}

/** Half the height of the standing pet, hair and all. */
function halfHeight(look: Look, face: FaceId): number {
  const box = petSticker(look, face, "stand").box;
  return (box.y1 - box.y0) / 2;
}

/** How long the trick's move takes, before the bow. */
export const TRICK_MS = 1100;

/** One way of doing the trick. */
interface TrickMove {
  /** Quarter turns in the whole move. */
  quarters: number;
  /** Rows it leaves the floor by, at the top of the move. */
  lift: number;
  /** Columns from where the pet stands that it starts at. */
  from: number;
}

/**
 * The moves a row of the trick's script can name in its first cell, by
 * id: a somersault, two turns on the spot, and a roll along the floor
 * that comes in from beyond the left edge. The word the caption shows for
 * a move is the row's own, as a gift's row names its prop and its lines.
 */
export const TRICK_MOVES = {
  flip: { quarters: 4, lift: 8, from: 0 },
  spin: { quarters: 8, lift: 0, from: 0 },
  roll: { quarters: 4, lift: 0, from: -36 },
} as const satisfies Record<string, TrickMove>;

/** Where the trick's pet is at one moment of its move. */
export interface TrickPose {
  /** Quarter turns done so far. */
  quarter: number;
  /** The corner of its turned picture. */
  x: number;
  y: number;
  /** The box of its pixels on the screen; a roll starts beyond column 0. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The column of its middle and the row of the floor under it. */
  mid: number;
  floor: number;
  /** Rows it is off the floor by. */
  lift: number;
  /** The column of the dust it kicks up, when it does: a roll, lying. */
  dust: number | null;
}

/** The dust's rows above the floor. */
const DUST_ROWS = 4;

/**
 * The trick's move `name` at `ms`. A flip and a spin turn about the pet's
 * middle, where the pet stands. A roll travels: its middle goes from left
 * to right at one pace whatever the look, so a wide pet starts cut by the
 * edge, and what it has turned onto rests on the floor.
 */
export function trickAt(
  look: Look,
  face: FaceId,
  name: string,
  ms: number,
): TrickPose {
  const moves: Record<string, TrickMove> = TRICK_MOVES;
  const move = moves[name] ?? TRICK_MOVES.flip;
  const p = Math.min(1, Math.max(0, ms / TRICK_MS));
  const quarter = Math.min(move.quarters - 1, Math.floor(p * move.quarters));
  const lift = Math.sin(p * Math.PI) * move.lift;
  const cx = PET_CX + move.from * (1 - p);
  const ground = groundOf(look);
  const t = turned(look, face, quarter);
  let floor = ground;
  let at: { x: number; y: number };
  if (move.from === 0) {
    at = held(t, cx, ground - halfHeight(look, face) - lift, CAPTION_ROWS);
  } else {
    // Upright it stands where it stands; turned, it lies on the floor
    // that is on the screen.
    if (t.rot !== 0) floor = Math.min(ground, SCREEN - 2);
    at = { x: Math.round(cx - (t.x0 + t.x1) / 2), y: floor - t.y1 };
  }
  const left = at.x + t.x0;
  const lying = move.from !== 0 && t.rot % 2 === 1;
  return {
    quarter,
    x: at.x,
    y: at.y,
    left,
    right: at.x + t.x1,
    top: at.y + t.y0,
    bottom: at.y + t.y1,
    mid: Math.floor(at.x + (t.x0 + t.x1) / 2),
    floor,
    lift,
    // Behind it, or at the screen's edge while its end is beyond it.
    dust: lying ? Math.max(0, left - EMOTES.puff.w - 1) : null,
  };
}

/** The trick: the move its row names, in quarter turns, then the bow. */
export function drawTrick(fb: FrameBuffer, m: PetModel, view: View): void {
  if (m.stateMs >= TRICK_MS) {
    drawStage(fb, m, view);
    return;
  }
  const name = variantRows(m, m.state)[m.variant]?.[0] ?? "";
  const face = m.stage.face;
  const pose = trickAt(m.look, face, name, m.stateMs);
  // The shadow and the dust go where the pet is, not where it was sent.
  drawShadow(fb, pose.mid, pose.floor, 17 - Math.round(pose.lift / 2));
  const pet = turned(m.look, face, pose.quarter);
  blitImg(fb, pet.img, pose.x, pose.y, { rot: pet.rot });
  if (pose.dust !== null) {
    blit(fb, EMOTES.puff, pose.dust, pose.floor - DUST_ROWS);
  }
  view.ox = pose.mid;
  view.oy = (pose.top + pose.bottom) / 2;
  drawCaption(fb, m, view);
}

/** The earthquake: the pet tumbles, the snacks fly, the caption rattles. */
export function drawShake(fb: FrameBuffer, m: PetModel, view: View): void {
  const t = m.stateMs;
  const cx = MID + Math.sin(t / 90) * 9;
  const cy = 47 + Math.cos(t / 130) * 5;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? PROPS.cheese : PROPS.cookie;
    const ang = t / 210 + i * Math.PI;
    const x = MID + Math.cos(ang) * 30 - s.w / 2;
    const y = 50 + Math.sin(ang * 1.3) * 18 - s.h / 2;
    drawProp(fb, s, x, y, { rot: Math.floor(t / 160) + i });
  }
  const top = CAPTION_Y + LINE_STEP + 2;
  const pet = turned(m.look, "shock", Math.floor(t / 120));
  const at = held(pet, cx, cy, top);
  blitImg(fb, pet.img, at.x, at.y, { rot: pet.rot });
  view.ox = cx;
  view.oy = cy;
  drawCaption(fb, m, view, Math.floor(t / 60) % 2);
}

// The scenes with something to do or to watch: feeding, the wardrobe, the
// dance floor, the flip and the earthquake. The soup game draws itself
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
  drawMeter(fb, EMOTES.iconFood, mx, my, m.stats.fullness, C.Orange, false);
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

/**
 * The standing pet turned by quarter turns about the middle of its own
 * sticker, that middle on (cx, cy) as far as the screen allows: it keeps
 * a pixel of margin at the sides and the bottom and never rises above
 * row `top`. A pet too tall for that leaves through the bottom. Returns
 * a function that draws it, and the column its middle ends up on, for
 * what has to go under it first.
 */
function turned(
  fb: FrameBuffer,
  look: Look,
  face: FaceId,
  turns: number,
  cx: number,
  cy: number,
  top: number,
): { mid: number; draw: () => void } {
  const pet = petSticker(look, face, "stand");
  const { w, h } = pet.img;
  const b = pet.box;
  const rot = ((turns % 4) + 4) % 4;
  // The box of the drawn pixels once the picture is turned.
  let x0 = b.x0;
  let x1 = b.x1;
  let y0 = b.y0;
  let y1 = b.y1;
  if (rot === 1) [x0, x1, y0, y1] = [h - 1 - b.y1, h - 1 - b.y0, b.x0, b.x1];
  if (rot === 2) {
    [x0, x1, y0, y1] = [w - 1 - b.x1, w - 1 - b.x0, h - 1 - b.y1, h - 1 - b.y0];
  }
  if (rot === 3) [x0, x1, y0, y1] = [b.y0, b.y1, w - 1 - b.x1, w - 1 - b.x0];
  const fit = (v: number, lo: number, hi: number): number =>
    Math.round(Math.max(lo, Math.min(hi, v)));
  const x = fit(cx - (x0 + x1) / 2, 1 - x0, SCREEN - 2 - x1);
  const y = fit(cy - (y0 + y1) / 2, top - y0, SCREEN - 2 - y1);
  return {
    mid: Math.round(x + (x0 + x1) / 2),
    draw: () => blitImg(fb, pet.img, x, y, { rot }),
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
 * The moves a row of the trick's script can name in its first cell: a
 * somersault, two turns on the spot, and a roll in from the left, which
 * starts as far left as the screen lets the pet go.
 */
export const TRICK_MOVES: Readonly<Record<string, TrickMove>> = {
  FLIP: { quarters: 4, lift: 8, from: 0 },
  SPIN: { quarters: 8, lift: 0, from: 0 },
  ROLL: { quarters: 4, lift: 0, from: -36 },
};

/** The trick: the move its row names, in quarter turns, then the bow. */
export function drawTrick(fb: FrameBuffer, m: PetModel, view: View): void {
  if (m.stateMs >= TRICK_MS) {
    drawStage(fb, m, view);
    return;
  }
  const name = variantRows(m, m.state)[m.variant]?.[0] ?? "";
  const move = TRICK_MOVES[name] ?? { quarters: 4, lift: 8, from: 0 };
  const p = m.stateMs / TRICK_MS;
  const lift = Math.sin(p * Math.PI) * move.lift;
  const cx = Math.round(PET_CX + move.from * (1 - p));
  const quarter = Math.floor(p * move.quarters);
  const ground = groundOf(m.look);
  const face = m.stage.face;
  const cy = ground - halfHeight(m.look, face) - lift;
  // The screen's edge can hold a wide pet back, so the shadow and the dust
  // go where the pet ends up.
  const pet = turned(fb, m.look, face, quarter, cx, cy, CAPTION_ROWS);
  const mid = pet.mid;
  drawShadow(fb, mid, ground, 17 - Math.round(lift / 2));
  // A roll kicks up dust behind it, every other quarter.
  if (move.from !== 0 && quarter % 2 === 1) {
    blit(fb, EMOTES.puff, mid - 34, ground - 4);
  }
  pet.draw();
  view.ox = mid;
  view.oy = cy;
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
  turned(fb, m.look, "shock", Math.floor(t / 120), cx, cy, top).draw();
  view.ox = cx;
  view.oy = cy;
  drawCaption(fb, m, view, Math.floor(t / 60) % 2);
}

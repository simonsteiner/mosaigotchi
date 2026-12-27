// The generic scene, which draws most states from whatever the script's
// beats last put on the stage. The pet stands full height under the band
// of the caption: it is placed from the top of its own picture, so tall
// hair moves the feet down, not the head up. A sub line rises on a band
// over the pet's feet; the idle screen puts the meters down both sides
// instead. A choice shows the pet chest up above two buttons, a zoom its
// face with the caption under it.

import { SCRIPTS } from "../dialogue.ts";
import { createFb, rect, type FrameBuffer } from "../fb.ts";
import { HICCUP_LINE } from "../gags.ts";
import { C, paintOf } from "../palette.ts";
import { GRIP, PROPS } from "../props.ts";
import { CHOICE_Y } from "../tuning.ts";
import {
  PetState,
  SCREEN,
  type FaceId,
  type Look,
  type PetModel,
  type PropId,
  type SpriteFrame,
} from "../types.ts";
import { cardAge, drawCard } from "./card.ts";
import { BUST_H, ZOOM_TOP, drawBust, drawZoom } from "./closeup.ts";
import { drawExtras, hiccups, restOf } from "./extras.ts";
import {
  BAND_H,
  CAPTION_ROWS,
  CAPTION_Y,
  LINE_STEP,
  captionLines,
  drawCaption,
  drawChoice,
  drawLines,
  drawMeters,
  metersShow,
  drawSub,
} from "./hud.ts";
import {
  drawPet,
  petSticker,
  sameLook,
  type PetAnchors,
  type PetDraw,
} from "./pet.ts";
import { drawProp } from "./prop.ts";
import type { View } from "./view.ts";

/** Where the pet stands when nothing moves it: its centre line. */
export const PET_CX = SCREEN / 2;
/** The ground row of a pet short enough to stand whole under a caption. */
export const GROUND = 77;
/**
 * The lowest the ground row goes for a taller one: its shoes leave the
 * bottom of the screen, and what is still too tall ends at the caption's
 * band (hud.ts).
 */
export const GROUND_MAX = 86;
/** Columns a pet steps to the left to make room for what it holds out. */
export const HOLD_SHIFT = 7;
/** Row of the top of the head of the bust above the choice buttons. */
export const BUST_TOP = CHOICE_Y - 1 - BUST_H;
/** The floor a lying pet rests on: clear of the sub line's band. */
export const LIE_FLOOR = SCREEN - BAND_H - 2;

export interface Stand {
  /** The row the pet's lowest pixel stands on. */
  ground: number;
  /** Rows its hair or hat reaches above the top of its head. */
  crown: number;
}

let standLook: Look | null = null;
const stand: Stand = { ground: GROUND, crown: 0 };

/**
 * Where a look stands: low enough for the top of its picture to clear a
 * caption of two lines, as far as GROUND_MAX allows. Measured once per
 * look, so the pet keeps its place from scene to scene.
 */
export function standOf(look: Look): Stand {
  if (standLook && sameLook(standLook, look)) return stand;
  const pet = petSticker(look, null, "stand");
  const fits = CAPTION_ROWS + pet.foot - pet.box.y0;
  stand.ground = Math.max(GROUND, Math.min(GROUND_MAX, fits));
  stand.crown = pet.top - pet.box.y0;
  standLook = { ...look };
  return stand;
}

export function groundOf(look: Look): number {
  return standOf(look).ground;
}

export function propOf(id: string | undefined): SpriteFrame | null {
  if (!id || id === "none" || !(id in PROPS)) return null;
  return PROPS[id as Exclude<PropId, "none">];
}

/** The soft shadow a pet or a prop casts on the floor around row y. */
export function drawShadow(
  fb: FrameBuffer,
  cx: number,
  y: number,
  half: number = 17,
): void {
  cx = Math.round(cx);
  rect(fb, cx - half, y, half * 2 + 1, 1, C.Night);
  rect(fb, cx - half + 3, y - 1, half * 2 - 5, 1, C.Night);
  rect(fb, cx - half + 3, y + 1, half * 2 - 5, 1, C.Night);
}

export interface Actor {
  /** Column of the pet's centre line. */
  cx: number;
  /** Row its lowest pixel is on right now. */
  ground: number;
  /** Row of the floor under it: where its shadow lies. */
  floor: number;
  face: FaceId;
  o: PetDraw;
}

/** Rows a cheering pet bounces. */
const CHEER_ROWS = 2;

/** The pet's place, face and frame for this instant of idle animation. */
export function actor(
  m: PetModel,
  view: View,
  cx: number,
  ground: number,
): Actor {
  const st = m.stage;
  const o: PetDraw = {};
  let face = st.face;
  let floor = ground;
  if (face === "neutral" && view.t % 3400 < 160) face = "blink";
  if (st.pose === "stand" || st.pose === "hold") {
    o.bob = Math.floor(view.t / 600) % 2 === 1;
  } else if (st.pose === "cheer") {
    // A bounce: the top of it is where the pet stands, so no jump ever
    // carries a head into the caption.
    floor = ground + CHEER_ROWS;
    if (Math.floor(view.t / 250) % 2 === 0) ground = floor;
  } else if (st.pose === "walk") {
    o.frame = Math.floor(view.t / 200) % 2 === 1 ? 1 : 0;
  } else if (st.pose === "dance") {
    o.frame = Math.floor(view.t / 300) % 2 === 1 ? 1 : 0;
  }
  if (st.pose === "hold") cx -= HOLD_SHIFT;
  return { cx, ground, floor, face, o };
}

/**
 * What the pet holds, set on its hand by the prop's grip point, with the
 * fingers closed over it: hair may hide the arm, the grip still shows
 * who holds the thing. Returns the middle of the prop's top edge: where
 * its steam rises from.
 */
export function drawHeld(
  fb: FrameBuffer,
  id: PropId,
  at: PetAnchors,
  look: Look,
): { x: number; y: number } | null {
  const s = propOf(id);
  if (!s) return null;
  const [gx, gy] = GRIP[id] ?? [Math.floor(s.w / 2), s.h - 1];
  const x = at.handX - gx;
  const y = at.handY - gy;
  drawProp(fb, s, x, y);
  // Skin, fur or leaf: a thumb and three fingers, four by three.
  const [, fill = C.Skin3, shade = C.Skin4] = paintOf(look).ramps[0] ?? [];
  rect(fb, at.handX - 1, at.handY - 1, 4, 2, fill);
  rect(fb, at.handX, at.handY - 2, 2, 1, fill);
  rect(fb, at.handX - 1, at.handY + 1, 4, 1, shade);
  return { x: x + s.w / 2, y: y - 2 };
}

/**
 * The pet standing (or lying) on the floor, with all that goes with it;
 * `dx` moves it sideways. Returns where its head, mouth and hand are.
 */
export function drawFigure(
  fb: FrameBuffer,
  m: PetModel,
  view: View,
  dx: number = 0,
): PetAnchors {
  const st = m.stage;
  if (m.state === PetState.Idle && metersShow(m)) drawMeters(fb, m, view);
  let at: PetAnchors;
  if (st.pose === "lie" && m.look.mobility !== "wheelchair") {
    drawShadow(fb, PET_CX, LIE_FLOOR, 30);
    at = drawPet(fb, m.look, PET_CX, LIE_FLOOR, st.face, "lie");
  } else {
    const a = actor(m, view, PET_CX + dx, groundOf(m.look));
    const rest = restOf(m);
    drawShadow(fb, a.cx, a.floor + rest);
    const ground = a.ground + (hiccups(m) ? 0 : rest);
    at = drawPet(fb, m.look, a.cx, ground, a.face, st.pose, a.o);
  }
  view.ox = at.headX;
  view.oy = at.headY;
  if (st.pose === "hold") {
    const top = drawHeld(fb, st.prop, at, m.look);
    if (top && st.fx === "steam") {
      view.ox = top.x;
      view.oy = top.y;
    }
  }
  drawExtras(fb, m, view, at);
  // The caption goes on last: its band ends whatever reached into it.
  drawCaption(fb, m, view);
  if (m.state === PetState.Idle) return at;
  // A hiccup is spelled out where the sub line stands, clear of any head.
  if (hiccups(m)) drawSub(fb, HICCUP_LINE, view, C.Orange);
  else drawSub(fb, st.sub, view, C.Mint, st.pulse);
  return at;
}

/** The pet chest up, the question above it and the two buttons below. */
function drawAsk(fb: FrameBuffer, m: PetModel, view: View): void {
  const face = actor(m, view, PET_CX, GROUND).face;
  // From the top of the picture down: a tall hat lowers the head, and the
  // buttons then cut the bust a little higher.
  const lines = captionLines(m);
  const cap = lines > 0 ? CAPTION_Y + lines * LINE_STEP : 0;
  const top = Math.max(BUST_TOP, cap + standOf(m.look).crown);
  drawBust(fb, m.look, face, PET_CX, top, CHOICE_Y - 1);
  view.ox = PET_CX;
  view.oy = top + 16;
  drawExtras(fb, m, view, {
    headX: PET_CX,
    headY: top + 16,
    mouthX: PET_CX,
    mouthY: top + 23,
    handX: PET_CX + 15,
    handY: CHOICE_Y - 2,
    left: PET_CX - 20,
    right: PET_CX + 20,
    top,
  });
  drawCaption(fb, m, view);
  drawChoice(fb, m);
}

/**
 * The row of a close-up the caption strip must stay under: the widest
 * mouth of parts/big.ts ends 53 rows under the top of the doubled head,
 * and three rows of chin go with it. A fourth would bring in the first
 * row of a plant's leaves, which start there, as a line across the screen.
 */
const ZOOM_CHIN = ZOOM_TOP + 53 + 3;
/** Where a lifted close-up is drawn first; allocated once, as on the device. */
const SCRATCH: FrameBuffer = createFb();

/**
 * The close-up: the face fills the screen and the caption stands on a
 * black strip under it, so it reads on any skin. With a choice the strip
 * ends above the two buttons, and the face moves up as far as it takes
 * to keep the mouth clear of the strip.
 */
function drawCloseup(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  const choice = SCRIPTS[m.state].choice !== undefined;
  const rows = captionLines(m) * LINE_STEP + 3;
  const top = (choice ? CHOICE_Y - 1 : SCREEN) - rows;
  const lift = Math.max(0, ZOOM_CHIN - top);
  view.ox = SCREEN / 2;
  view.oy = SCREEN / 2;
  if (lift > 0) {
    SCRATCH.fill(0);
    drawZoom(SCRATCH, m.look, st.face);
    fb.set(SCRATCH.subarray(lift * SCREEN));
  } else {
    drawZoom(fb, m.look, st.face);
  }
  rect(fb, 0, top, SCREEN, SCREEN - top, C.Off);
  rect(fb, 0, top, SCREEN, 1, C.Slate);
  drawLines(fb, m, top + 3);
  if (choice) drawChoice(fb, m);
}

/** The generic scene. */
export function drawStage(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) drawCard(fb, st.big, st.tone, cardAge(m));
  else if (st.zoom) drawCloseup(fb, m, view);
  else if (SCRIPTS[m.state].choice) drawAsk(fb, m, view);
  else drawFigure(fb, m, view);
}

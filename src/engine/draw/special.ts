// The screens with nobody on the stage, or nobody yet: boot, adoption, the
// menu, the empty room after the pet has left, the flat battery.

import { MENU } from "../activities/index.ts";
import { ADOPT_PROMPT } from "../dialogue.ts";
import { EMOTES } from "../emotes.ts";
import {
  blit,
  lineWidth,
  pset,
  rect,
  textBig,
  textBold,
  type FrameBuffer,
} from "../fb.ts";
import { wrap } from "../font.ts";
import { C } from "../palette.ts";
import { PROPS } from "../props.ts";
import { CHOICE_Y } from "../tuning.ts";
import { SCREEN, type ColorIndex, type PetModel } from "../types.ts";
import { drawWord } from "./card.ts";
import {
  CAPTION_COLS,
  CAPTION_Y,
  LINE_STEP,
  captionBand,
  drawCaption,
  drawChoice,
  drawLines,
  nameTone,
  pulseOn,
} from "./hud.ts";
import { drawPet } from "./pet.ts";
import { drawProp } from "./prop.ts";
import { PET_CX, actor, drawShadow, groundOf } from "./stage.ts";
import type { View } from "./view.ts";
import { drawMini } from "./visit.ts";

const MID = SCREEN / 2;

/**
 * The palette colours the boot screen lays out as tiles, in palette order:
 * every one that shows on a black screen, the same number in each row.
 */
const MOSAIC: readonly ColorIndex[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 10, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  25, 26, 27, 28, 29, 30, 31,
];
const MOSAIC_COLS = MOSAIC.length / 2;
const MOSAIC_Y = 52;
/** Rows of the wordmark and of the line under it. */
const BOOT_TITLE_Y = 20;
const BOOT_TAIL_Y = 33;

/**
 * The boot screen: the name as one line of the caption font, as on the
 * page, the line under it, and the palette coming up tile by tile.
 */
export function drawBoot(fb: FrameBuffer, m: PetModel): void {
  const [title = "", tail = ""] = m.stage.big.split("|");
  const tx = Math.round(MID - lineWidth(title, true) / 2);
  textBold(fb, title, tx, BOOT_TITLE_Y, m.stage.tone);
  wrap(tail, CAPTION_COLS).forEach((line, i) => {
    const x = Math.round(MID - lineWidth(line) / 2);
    textBig(fb, line, x, BOOT_TAIL_Y + i * LINE_STEP, C.Silver);
  });
  const shown = Math.floor(Math.min(1, m.stateMs / 1000) * MOSAIC.length);
  const x0 = Math.round(MID - (MOSAIC_COLS * 5 - 1) / 2);
  for (let i = 0; i < shown; i++) {
    const x = x0 + (i % MOSAIC_COLS) * 5;
    const y = MOSAIC_Y + Math.floor(i / MOSAIC_COLS) * 5;
    rect(fb, x, y, 4, 4, MOSAIC[i] ?? C.White);
  }
}

/** The pet being put together: the question, then the name as typed. */
export function drawAdopt(fb: FrameBuffer, m: PetModel, view: View): void {
  const a = actor(m, view, PET_CX, groundOf(m.look));
  drawShadow(fb, a.cx, a.floor);
  drawPet(fb, m.look, a.cx, a.ground, a.face, "stand", a.o);
  // Question and name share the caption's band: the pet starts under it.
  captionBand(fb, view, 2);
  const y = drawLines(fb, m, CAPTION_Y);
  const text = m.name || ADOPT_PROMPT;
  const w = lineWidth(text, m.name !== "");
  const x = Math.round(MID - w / 2) - 1;
  if (m.name) textBold(fb, text, x, y, nameTone(m.look));
  else textBig(fb, text, x, y, C.Grey);
  if (pulseOn(view)) rect(fb, x + w + 2, y, 2, 7, C.White);
}

/** The menu: one item at a time, its name on top and its icon big. */
export function drawMenu(fb: FrameBuffer, m: PetModel, view: View): void {
  const item = MENU[m.menu];
  if (!item) return;
  drawWord(fb, item.label, MID, 4, C.Yellow);
  const s = PROPS[item.icon];
  const bob = Math.round(Math.sin(view.t / 350) * 1.5);
  drawShadow(fb, MID, 66, 15);
  drawProp(fb, s, MID - s.w, 43 - s.h + bob, { big: true });
  const nudge = Math.floor(view.t / 450) % 2;
  blit(fb, EMOTES.chevron, 2 - nudge, 39, { flipX: true });
  blit(fb, EMOTES.chevron, 73 + nudge, 39);
  const x0 = Math.round(MID - (MENU.length * 6 + 3) / 2);
  let x = x0;
  MENU.forEach((_, i) => {
    const on = i === m.menu;
    rect(fb, x, 73, on ? 7 : 3, 3, on ? C.Yellow : C.Slate);
    x += on ? 10 : 6;
  });
}

/** A battery four times the size of the hud's, empty but for a sliver. */
function bigBattery(
  fb: FrameBuffer,
  x: number,
  y: number,
  c: ColorIndex,
): void {
  rect(fb, x + 2, y, 32, 20, c);
  rect(fb, x, y + 2, 36, 16, c);
  rect(fb, x + 4, y + 4, 28, 12, C.Off);
  rect(fb, x + 36, y + 6, 4, 8, c);
  rect(fb, x + 6, y + 6, 3, 8, c);
}

export function drawDead(fb: FrameBuffer, m: PetModel): void {
  // The screen is off; the outline is the charge-me blink of a dead device.
  if (m.stateMs % 2000 >= 300) return;
  bigBattery(fb, 20, 24, C.Red);
  blit(fb, EMOTES.plug, 34, 49, { tint: C.Red, scale: 2 });
}

/** The room after the pet has left: a tumbleweed, and the way back. */
export function drawGone(fb: FrameBuffer, m: PetModel, view: View): void {
  const floor = CHOICE_Y - 4;
  // Where the pet stood: its outline is left, small enough to show whole
  // between the question and the buttons, as dark as the screen goes.
  drawMini(fb, m.look, PET_CX, floor, "neutral", "stand", 0, false, C.Night);
  for (let gx = 1; gx < SCREEN; gx += 3) pset(fb, gx, floor + 1, C.Slate);
  const weed = PROPS.tumbleweed;
  const x = Math.round(((view.t / 26) % 112) - 16);
  const air = Math.abs(Math.sin(view.t / 280));
  const y = floor - weed.h - Math.round(air * 7);
  drawShadow(fb, x + 7, floor, 6 - Math.round(air * 2));
  if (air < 0.35) blit(fb, EMOTES.puff, x - 8, floor - 4);
  drawProp(fb, weed, x, y, { rot: Math.floor(view.t / 200), edge: false });
  drawCaption(fb, m, view);
  drawChoice(fb, m);
}

// The generic scene: caption on top, the pet in the middle, a line or the
// stat meters below. Most states are drawn by this alone, from whatever the
// script's beats last put on the stage. Also the pieces the custom scenes
// in special.ts reuse (caption, text card, choice buttons).

import { SCRIPTS } from "../dialogue.ts";
import { blit, frame, pset, rect, textLines, type FrameBuffer } from "../fb.ts";
import { textWidth, wrap, SMALL_W } from "../font.ts";
import { variantRows } from "../model.ts";
import { C } from "../palette.ts";
import { PROPS } from "../props.ts";
import {
  PetState,
  SCREEN,
  type ColorIndex,
  type FaceId,
  type PetModel,
  type PropId,
  type SpriteFrame,
} from "../types.ts";
import { drawPet, type PetDraw } from "./pet.ts";
import type { View } from "./view.ts";

/** Where the pet's 18 x 25 box sits when nothing moves it. */
export const PET_X = 15;
export const PET_Y = 13;

const SUB_Y = 42;
const BUTTON_Y = 38;
const BUTTON_H = 9;
const BUTTON_W = 22;

export function propOf(id: string | undefined): SpriteFrame | null {
  if (!id || id === "none" || !(id in PROPS)) return null;
  return PROPS[id as Exclude<PropId, "none">];
}

/** The top text: at most two small lines, centred. */
export function drawCaption(
  fb: FrameBuffer,
  text: string,
  c: ColorIndex,
): void {
  if (text) textLines(fb, wrap(text, 12), 1, c, false);
}

/** One small line near the bottom edge. */
export function drawSub(fb: FrameBuffer, text: string): void {
  if (text) textLines(fb, [text], SUB_Y, C.Mint, false);
}

/**
 * A full-screen text card. "A|B": A in the big font when its words fit
 * eight to a line (small font otherwise), B under it, small and mint.
 */
export function drawCard(
  fb: FrameBuffer,
  text: string,
  tone: ColorIndex,
): void {
  const [head = "", tail = ""] = text.split("|");
  let lines = wrap(head, 8);
  const tooWide = head.split(" ").some((w) => [...w].length > 8);
  const big = !tooWide && lines.length <= 4;
  if (!big) lines = wrap(head, 12);
  const tails = tail ? wrap(tail, 12) : [];
  const height = lines.length * (big ? 9 : 6) + tails.length * 6;
  let y = Math.max(1, Math.round((SCREEN - height) / 2));
  y = textLines(fb, lines, y, tone, big);
  if (tails.length > 0) textLines(fb, tails, y + (big ? 1 : 2), C.Mint, false);
}

/** The two answer buttons; the one under the cursor is lit. */
export function drawChoice(fb: FrameBuffer, m: PetModel): void {
  const choice = SCRIPTS[m.state].choice;
  if (!choice) return;
  const labels = [choice.yes, choice.no];
  const tints: readonly ColorIndex[] = [C.Sky, C.Pink];
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? 1 : 25;
    const tint = tints[i] ?? C.Sky;
    const label = labels[i] ?? "";
    const lit = m.cursor === i;
    if (lit) rect(fb, x, BUTTON_Y, BUTTON_W, BUTTON_H, tint);
    else frame(fb, x, BUTTON_Y, BUTTON_W, BUTTON_H, tint);
    textLines(fb, [label], BUTTON_Y + 2, lit ? C.Off : tint, false, x + 11);
  }
}

function drawMeters(fb: FrameBuffer, m: PetModel): void {
  const bars: readonly [number, ColorIndex][] = [
    [m.stats.fullness, C.Yellow],
    [m.stats.affection, C.Pink],
    [m.stats.ego, C.Sky],
  ];
  bars.forEach(([value, c], i) => {
    const x = 1 + i * 16;
    rect(fb, x, 44, 14, 3, C.Slate);
    rect(fb, x, 44, Math.round((14 * value) / 100), 3, c);
  });
}

/** A battery outline; `level` 0 leaves it empty, 1 adds a red sliver. */
export function drawBattery(
  fb: FrameBuffer,
  x: number,
  y: number,
  c: ColorIndex,
  level: number,
): void {
  frame(fb, x, y, 10, 6, c);
  rect(fb, x + 10, y + 2, 1, 2, c);
  if (level > 0) rect(fb, x + 2, y + 2, 2, 2, C.Red);
}

export interface Actor {
  x: number;
  y: number;
  face: FaceId;
  o: PetDraw;
}

/** The pet's place, face and frame for this instant of idle animation. */
export function actor(m: PetModel, view: View, x: number, y: number): Actor {
  const st = m.stage;
  const o: PetDraw = {};
  let face = st.face;
  if (face === "neutral" && view.t % 3400 < 160) face = "blink";
  if (st.pose === "stand" || st.pose === "hold") {
    o.bob = Math.floor(view.t / 600) % 2 === 1;
  } else if (st.pose === "cheer") {
    if (Math.floor(view.t / 250) % 2 === 1) y -= 1;
  } else if (st.pose === "walk") {
    o.step = Math.floor(view.t / 200) % 2 === 1;
  }
  if (st.pose === "hold") x -= 5;
  // A pat ruffles the hair from side to side.
  if (m.state === PetState.Pat) o.ruffle = Math.floor(view.t / 140) % 2;
  return { x, y, face, o };
}

function drawProp(fb: FrameBuffer, m: PetModel, view: View, a: Actor): void {
  const id = m.stage.prop;
  const s = propOf(id);
  if (!s) return;
  if (m.stage.pose === "hold") {
    // Beside the outstretched hand (row 18 of the pet's box) and low enough
    // to clear the chin, so a bowl never hides the mouth.
    const x = a.x + 16;
    const y = a.y + 21 - s.h;
    blit(fb, s, x, y);
    if (m.stage.fx === "steam") {
      view.ox = x + s.w / 2;
      view.oy = y - 1;
    }
    return;
  }
  if (id === "bubble") {
    const bx = a.x + 19;
    const by = a.y + 1;
    blit(fb, s, bx, by);
    const dots = Math.floor(view.t / 300) % 4;
    for (let i = 0; i < dots; i++) pset(fb, bx + 4 + i * 2, by + 3, C.White);
  } else if (id === "speech") {
    blit(fb, s, a.x + 20, a.y + 2);
  } else if (id === "bolt") {
    blit(fb, s, a.x - 6, a.y + 5);
  } else {
    blit(fb, s, a.x + 20, a.y + 24 - s.h);
  }
}

function drawStars(fb: FrameBuffer, view: View, a: Actor): void {
  for (let i = 0; i < 3; i++) {
    const ang = view.t / 260 + (i * Math.PI * 2) / 3;
    const x = a.x + 8 + Math.cos(ang) * 11;
    const y = a.y + 4 + Math.sin(ang) * 3;
    blit(fb, PROPS.star, Math.round(x), Math.round(y));
  }
}

function drawSnacks(fb: FrameBuffer, m: PetModel): void {
  const s = propOf(variantRows(m, m.state)[m.variant]?.[1]);
  if (!s) return;
  for (const y of m.snacks) {
    if (y >= 0) blit(fb, s, Math.round(24 - s.w / 2), Math.round(y));
  }
}

/** The generic scene. */
export function drawStage(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) {
    drawCard(fb, st.big, st.tone);
    return;
  }
  drawCaption(fb, st.caption, st.tone);
  const hasChoice = SCRIPTS[m.state].choice !== undefined;

  if (st.pose === "lie") {
    drawPet(fb, m.look, 11, 21, st.face, "lie");
    view.ox = 24;
    view.oy = 26;
  } else {
    const a = actor(m, view, PET_X, hasChoice ? PET_Y - 1 : PET_Y);
    const hic =
      m.state === PetState.Hiccup &&
      m.stateMs >= 1100 &&
      m.stateMs % 1100 < 180;
    if (hic) {
      a.y -= 2;
      const hx = a.x + 20;
      textLines(
        fb,
        ["HIC"],
        a.y + 3,
        C.Orange,
        false,
        hx + textWidth("HIC", SMALL_W) / 2,
      );
    }
    view.ox = a.x + 9;
    view.oy = a.y + 9;
    drawPet(fb, m.look, a.x, a.y, a.face, st.pose, a.o);
    drawProp(fb, m, view, a);
    if (st.fx === "stars") drawStars(fb, view, a);
  }

  if (m.state === PetState.Feed) drawSnacks(fb, m);
  if (m.state === PetState.BatteryLow && view.t % 900 < 600) {
    drawBattery(fb, 36, 19, C.White, 1);
  }
  if (m.state === PetState.Idle) drawMeters(fb, m);
  else if (hasChoice) drawChoice(fb, m);
  else drawSub(fb, st.sub);
}

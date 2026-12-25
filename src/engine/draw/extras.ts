// What a few states add to the generic scene around the pet's head: a
// thought bubble, a rain cloud, circling stars, a battery. One small thing
// per state, beside the head and never ringed around it.

import { EMOTES } from "../emotes.ts";
import { blit, rect, type FrameBuffer } from "../fb.ts";
import { C } from "../palette.ts";
import { PROPS } from "../props.ts";
import { PetState, SCREEN, type PetModel } from "../types.ts";
import { CAPTION_ROWS, drawBattery } from "./hud.ts";
import type { PetAnchors } from "./pet.ts";
import { drawProp } from "./prop.ts";
import type { View } from "./view.ts";

const S = PetState;

/** The first row under a two line caption: nothing floats above it. */
const CAPTION_END = CAPTION_ROWS + 1;

/** A hiccup comes every HIC_MS and lifts the pet for HIC_UP_MS. */
const HIC_MS = 1100;
const HIC_UP_MS = 220;
/** Rows a hiccup lifts the pet. */
const HIC_ROWS = 3;

/** True while a hiccup has the pet in the air. */
export function hiccups(m: PetModel): boolean {
  return (
    m.state === S.Hiccup &&
    m.stateMs >= HIC_MS &&
    m.stateMs % HIC_MS < HIC_UP_MS
  );
}

/**
 * Rows the pet rests below its usual place in this state. With hiccups it
 * stands that much lower, so the top of each hop is where it usually
 * stands and no hop carries its head into the caption.
 */
export function restOf(m: PetModel): number {
  return m.state === S.Hiccup ? HIC_ROWS : 0;
}

/** A rain cloud beside the head, its drops falling in turn. */
function drawCloud(fb: FrameBuffer, view: View, x: number, y: number): void {
  const sway = Math.round(Math.sin(view.t / 700) * 1.5);
  blit(fb, EMOTES.cloud, x + sway, y);
  for (let i = 0; i < 3; i++) {
    const fall = ((view.t + i * 330) % 990) / 990;
    blit(fb, EMOTES.drop, x + sway + 2 + i * 5, y + 9 + Math.round(fall * 12));
  }
}

/** Three stars on a flat ring over the head. */
function drawStars(fb: FrameBuffer, view: View, at: PetAnchors): void {
  for (let i = 0; i < 3; i++) {
    const ang = view.t / 260 + (i * Math.PI * 2) / 3;
    const x = at.headX - 4 + Math.cos(ang) * 25;
    const y = at.headY - 17 + Math.sin(ang) * 4;
    blit(fb, PROPS.star, Math.round(x), Math.round(y));
  }
}

/** Two exclamation marks that jump. */
function drawBangs(fb: FrameBuffer, view: View, x: number, y: number): void {
  const up = Math.floor(view.t / 180) % 2;
  blit(fb, EMOTES.bang, x, y - up);
  blit(fb, EMOTES.bang, x + 5, y - 1 + up);
}

export function drawExtras(
  fb: FrameBuffer,
  m: PetModel,
  view: View,
  at: PetAnchors,
): void {
  const st = m.stage;
  const side = at.headX + 17;
  const high = Math.max(CAPTION_END, at.headY - 15);
  switch (m.state) {
    case S.Overthink: {
      blit(fb, PROPS.bubble, side, high);
      const dots = Math.floor(view.t / 300) % 4;
      for (let i = 0; i < dots; i++) {
        rect(fb, side + 5 + i * 4, high + 5, 2, 2, C.Slate);
      }
      break;
    }
    case S.HotTake:
      blit(fb, PROPS.speech, side, high);
      break;
    case S.Charged:
      drawProp(
        fb,
        PROPS.bolt,
        at.headX - 36,
        high + Math.round(Math.sin(view.t / 200)),
      );
      break;
    case S.BatteryLow:
      if (view.t % 900 < 600) {
        drawBattery(fb, SCREEN - 22, high + 3, C.White, 1, C.Red);
      }
      break;
    case S.PatAsk: {
      // A hand that shows the rub: up and down beside the head, never
      // resting on hair or on what the pet wears on it.
      const rub = Math.round(Math.sin(view.t / 220) * 3);
      const x = Math.min(at.right + 3, SCREEN - 2 - EMOTES.hand.w);
      drawProp(fb, EMOTES.hand, x, at.headY - 6 + rub);
      break;
    }
    case S.ChoreIgnored:
    case S.Return:
      if (st.face === "sad") drawCloud(fb, view, at.headX - 38, high);
      break;
    case S.Dizzy:
      drawStars(fb, view, at);
      break;
    case S.Flirt:
      if (m.stateMs < 600) {
        const spark = m.stateMs % 240 < 120 ? EMOTES.spark : EMOTES.sparkSmall;
        const pad = spark === EMOTES.spark ? 0 : 2;
        blit(fb, spark, at.headX + 17 + pad, at.headY - 9 + pad, {
          tint: C.Yellow,
        });
      }
      break;
    case S.SoupIntro:
    case S.SpaceAsk:
      if (st.face === "shock") drawBangs(fb, view, at.headX - 30, high + 2);
      break;
    default:
      break;
  }
}

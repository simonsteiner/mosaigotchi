// The soup game's picture: the pet behind its bowl, the breath gauge on
// the left and the thermometer on the right.

import { drawCaption, pulseOn } from "../../draw/hud.ts";
import { drawPet, petSticker } from "../../draw/pet.ts";
import { PET_CX, actor } from "../../draw/stage.ts";
import type { View } from "../../draw/view.ts";
import { rect, type FrameBuffer } from "../../fb.ts";
import { C } from "../../palette.ts";
import {
  SCREEN,
  type ColorIndex,
  type FaceId,
  type PetModel,
} from "../../types.ts";
import { heatOf, soupStage } from "./rules.ts";

const MID = SCREEN / 2;

/** The pet's face over the bowl, coolest soup first. */
const FACES: readonly [FaceId, FaceId, FaceId] = ["happy", "neutral", "shock"];

/** The soup's colours, lava to lukewarm: surface, then what floats on it. */
const SOUP_COLOURS: readonly (readonly [ColorIndex, ColorIndex])[] = [
  [C.Yellow, C.Cream],
  [C.Orange, C.Yellow],
  [C.Red, C.Orange],
];

/** Row of the bowl's rim, its half width and the rows of its belly. */
const RIM_Y = 57;
const BOWL_RX = 26;
const BOWL_ROWS = 18;
/** Rows the pet's mouth stays above the rim: there is a face to blow. */
const MOUTH_UP = 9;

function drawBowl(fb: FrameBuffer, heat: number, t: number): void {
  const stage = soupStage(heat);
  const [soup, fleck] = SOUP_COLOURS[stage] ?? [C.Orange, C.Yellow];
  for (let r = 0; r <= BOWL_ROWS; r++) {
    const hw = Math.round(BOWL_RX * Math.sqrt(1 - (r / (BOWL_ROWS + 5)) ** 2));
    const y = RIM_Y + r;
    rect(fb, MID - hw, y, hw * 2 + 1, 1, C.White);
    const band = Math.round(hw * 0.4) + (r > BOWL_ROWS - 3 ? hw : 0);
    rect(fb, MID + hw - band, y, band + 1, 1, C.Silver);
    rect(fb, MID + hw - 2, y, 3, 1, C.Grey);
  }
  rect(fb, MID - 10, RIM_Y + BOWL_ROWS + 1, 21, 1, C.Grey);
  // The rim, and the soup inside it.
  for (let dy = -3; dy <= 3; dy++) {
    const hw = Math.round(BOWL_RX * Math.sqrt(1 - (dy / 3.7) ** 2));
    rect(fb, MID - hw, RIM_Y + dy, hw * 2 + 1, 1, C.White);
    if (Math.abs(dy) <= 2) {
      const sw = Math.round((BOWL_RX - 3) * Math.sqrt(1 - (dy / 2.7) ** 2));
      rect(fb, MID - sw, RIM_Y + dy, sw * 2 + 1, 1, soup);
    }
  }
  for (let i = 0; i < 4; i++) {
    const pop = Math.floor(t / 260 + i * 1.7) % 4;
    if (stage < 2 && pop > 1) continue;
    const x = MID - 17 + i * 11 + (pop % 2) * 2;
    rect(fb, x, RIM_Y - 1 + (i % 2), pop === 0 ? 3 : 2, 1, fleck);
  }
}

/**
 * A wisp of steam: a short curl on the soup itself, well under the pet's
 * mouth, never across its face.
 */
function drawWisp(fb: FrameBuffer, x: number, t: number, i: number): void {
  for (let k = 0; k < 3; k++) {
    const sway = Math.sin(t / 170 + k * 0.9 + i * 2) * 1.5;
    rect(fb, Math.round(x + sway), RIM_Y - 3 - k, 2, 1, C.Silver);
  }
}

/** The thermometer on the right: eight segments that empty as it cools. */
function drawHeat(fb: FrameBuffer, heat: number): void {
  const lit = Math.ceil(Math.max(0, heat) * 8);
  for (let k = 0; k < 8; k++) {
    const c = k >= 5 ? C.Red : k >= 2 ? C.Orange : C.Yellow;
    rect(fb, 72, 42 - k * 4, 5, 3, k < lit ? c : C.Slate);
  }
  const bulb = lit > 5 ? C.Red : lit > 2 ? C.Orange : C.Yellow;
  rect(fb, 72, 46, 5, 7, bulb);
  rect(fb, 71, 47, 7, 5, bulb);
}

/** The breath gauge on the left: three gusts, each longer than the last. */
function drawBreath(fb: FrameBuffer, view: View, blowing: boolean): void {
  const step = Math.floor(view.t / 180) % 4;
  for (let k = 0; k < 3; k++) {
    // Blown on, the gusts run towards the bowl; left alone, they pulse.
    const on = blowing ? step !== k : pulseOn(view);
    const c = blowing ? C.Mint : on ? C.Grey : C.Slate;
    const y = 34 + k * 5;
    rect(fb, 2, y, 4 + k * 2, 2, c);
    rect(fb, 5 + k * 2, y - 1, 2, 1, c);
  }
}

/**
 * The soup game: the pet behind its bowl, mouth clear of the rim; the soup
 * steams less as the owner blows. Gusts on the left run while the
 * microphone hears breath, a thermometer on the right says how hot the
 * soup still is.
 */
export function drawSoup(fb: FrameBuffer, m: PetModel, view: View): void {
  const heat = heatOf(m);
  const face = FACES[soupStage(heat)];
  const a = actor(m, view, PET_CX, 0);
  // Placed by the mouth, so a short pet looks over the rim like a tall one.
  const pet = petSticker(m.look, face, "stand", { bob: a.o.bob });
  const ground = RIM_Y - MOUTH_UP + pet.foot - pet.mouth.y;
  drawPet(fb, m.look, a.cx, ground, face, "stand", a.o);
  drawBowl(fb, heat, view.t);
  for (let i = 0; i < 3; i++) {
    if (heat > (2 - i) / 3) drawWisp(fb, MID - 12 + i * 12, view.t, i);
  }
  drawHeat(fb, heat);
  view.blowMs = heat < view.heat ? view.blowMs + 1 : 0;
  view.heat = heat;
  drawBreath(fb, view, view.blowMs > 0);
  drawCaption(fb, m, view);
}

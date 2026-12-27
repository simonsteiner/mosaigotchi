// The parts of a scene that are not the pet: the caption on top, the band
// with the sub line that rises over the pet's feet, the stat meters down
// both sides of the idle screen, the two choice buttons, the battery and
// the speech bubble. The caption stands on a band of its own: the rows it
// takes are cleared first, so no letter ever shares a pixel with the pet,
// and a hat too tall for the screen ends at the band with a clean edge.

import { SCRIPTS } from "../dialogue.ts";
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
import { LINE_COLS, wrap } from "../font.ts";
import { C, DARKER, PALE, paintOf, rgbOf } from "../palette.ts";
import {
  BATTERY_LOW,
  CHOICE_Y,
  METERS_MS,
  MOOD_LOW,
  PULSE_MS,
  PULSE_ON_MS,
} from "../tuning.ts";
import {
  SCREEN,
  type ColorIndex,
  type Look,
  type PetModel,
  type SpriteFrame,
  type StatKey,
} from "../types.ts";
import type { View } from "./view.ts";

const MID = SCREEN / 2;

/** Characters per line of a caption or a sub: 71 pixels, 4 to each side. */
export const CAPTION_COLS = LINE_COLS;
/** Row of the first caption line, and rows from one line to the next. */
export const CAPTION_Y = 1;
export const LINE_STEP = 8;
/**
 * Rows a caption of two lines takes from the top of the screen, the free
 * row under it included: a standing pet starts below (stage.ts).
 */
export const CAPTION_ROWS = CAPTION_Y + 2 * LINE_STEP;

/** Rows of the band the sub line stands on; it covers the pet's feet. */
export const BAND_H = 10;
/** Rows the band rises or sinks per millisecond. */
export const BAND_SPEED = 0.075;

/** The choice buttons: two across, from tuning's CHOICE_Y down. */
export const BUTTON_H = 14;
export const BUTTON_W = 37;
export const BUTTON_X: readonly number[] = [2, MID + 1];

/**
 * True in the lit part of the pulse. Everything that blinks asks here, so
 * the whole screen keeps one time.
 */
export function pulseOn(view: View): boolean {
  return view.t % PULSE_MS < PULSE_ON_MS;
}

/** How bright a palette colour is, 0 to 255. */
function luma(c: ColorIndex): number {
  const [r, g, b] = rgbOf(c);
  return 0.3 * r + 0.59 * g + 0.11 * b;
}

/** Below this a colour is too dim for lettering on the black screen. */
const NAME_LUMA = 115;

/**
 * The colour a pet's name is written in: the colour of its top (of its
 * leaves, for a plant), or that colour's pale neighbour when it is too
 * dark to read on the black screen.
 */
export function nameTone(look: Look): ColorIndex {
  const ramps = paintOf(look).ramps;
  const ramp = (look.species === "plant" ? ramps[0] : ramps[2]) ?? [1, 1, 1];
  if (luma(ramp[1]) >= NAME_LUMA) return ramp[1];
  return PALE[ramp[1] & 31] ?? C.Silver;
}

/** How many lines the stage's caption takes. */
export function captionLines(m: PetModel): number {
  const st = m.stage;
  if (!st.caption) return 0;
  const named = st.named && m.name !== "";
  const rest = named ? st.caption.slice(m.name.length + 1) : st.caption;
  return wrap(rest, CAPTION_COLS).length + (named ? 1 : 0);
}

/**
 * Clears the band a top caption of `lines` lines stands on, plus `extra`
 * rows, and tells the view, so particles stay out of it too. Returns the
 * first row under the band.
 */
export function captionBand(
  fb: FrameBuffer,
  view: View,
  lines: number,
  extra: number = 0,
): number {
  if (lines <= 0) return 0;
  const rows = CAPTION_Y + lines * LINE_STEP + extra;
  rect(fb, 0, 0, SCREEN, rows, C.Off);
  view.cap = Math.max(view.cap, rows);
  return rows;
}

/**
 * The stage's caption as centred lines from row y down. A caption that
 * opens with the pet's name (stage.named) gets the name as its own bold
 * line in the pet's colour; the rest follows in the stage's tone. Returns
 * the row the next line would start on.
 */
export function drawLines(fb: FrameBuffer, m: PetModel, y: number): number {
  const st = m.stage;
  if (!st.caption) return y;
  let rest = st.caption;
  if (st.named && m.name) {
    const x = Math.round(MID - lineWidth(m.name, true) / 2);
    textBold(fb, m.name, x, y, nameTone(m.look));
    rest = rest.slice(m.name.length + 1);
    y += LINE_STEP;
  }
  for (const line of wrap(rest, CAPTION_COLS)) {
    textBig(fb, line, Math.round(MID - lineWidth(line) / 2), y, st.tone);
    y += LINE_STEP;
  }
  return y;
}

/**
 * The top text on its band, drawn after the scene: whatever reached into
 * the band's rows is cut off there. `dy` moves the text down (a rattle).
 * Returns the row the next line would start on.
 */
export function drawCaption(
  fb: FrameBuffer,
  m: PetModel,
  view: View,
  dy: number = 0,
): number {
  const lines = captionLines(m);
  if (lines === 0) return CAPTION_Y;
  captionBand(fb, view, lines, dy);
  return drawLines(fb, m, CAPTION_Y + dy);
}

/** Moves the band towards up (a sub line to show) or down, by one frame. */
export function stepBand(view: View, up: boolean, dtMs: number): void {
  const d = dtMs * BAND_SPEED;
  view.band = up ? Math.min(BAND_H, view.band + d) : Math.max(0, view.band - d);
}

/**
 * The band as far as it has risen, and the sub line once there is room.
 * With `pulse` the line shows in the lit part of the pulse only; the band
 * stays.
 */
export function drawSub(
  fb: FrameBuffer,
  text: string,
  view: View,
  tone: ColorIndex = C.Mint,
  pulse: boolean = false,
): void {
  const rows = Math.round(view.band);
  if (rows <= 0) return;
  const top = SCREEN - rows;
  rect(fb, 0, top, SCREEN, rows, C.Off);
  rect(fb, 0, top, SCREEN, 1, C.Slate);
  if (!text || rows < BAND_H || (pulse && !pulseOn(view))) return;
  textBig(fb, text, Math.round(MID - lineWidth(text) / 2), top + 2, tone);
}

const SEGMENTS = 6;

/**
 * One meter: its icon, then six segments that fill from the bottom.
 * `alarm` is the lit half of a low meter's blink.
 */
export function drawMeter(
  fb: FrameBuffer,
  icon: SpriteFrame,
  x: number,
  y: number,
  value: number,
  c: ColorIndex,
  alarm: boolean,
): void {
  blit(fb, icon, x, y);
  const lit = Math.round((SEGMENTS * Math.max(0, Math.min(100, value))) / 100);
  for (let k = 0; k < SEGMENTS; k++) {
    const sy = y + 9 + (SEGMENTS - 1 - k) * 3;
    const on = k < lit ? c : C.Slate;
    // A low meter flashes its last segment red; the icon stays put.
    rect(fb, x + 1, sy, 5, 2, alarm && k === 0 ? C.Red : on);
  }
}

/** The colour of each need's meter; the lab's swatches read it too. */
export const METER_TONES: Readonly<Record<StatKey, ColorIndex>> = {
  fullness: C.Orange,
  affection: C.Pink,
  ego: C.Lilac,
};

/** Where the meters sit: a column each side, two rows of them. */
export const METER_X: readonly number[] = [1, SCREEN - 8];
export const METER_Y: readonly number[] = [20, 50];

/**
 * True while the idle screen shows its meters: for METERS_MS after the pet
 * comes back from a scene (a scene is what raises a need), for as long
 * after the cable goes in or out or the lab moves a meter (`news`), and
 * while a need or the battery is low. Decay alone brings them back only
 * once it has made a need low.
 */
export function metersShow(m: PetModel): boolean {
  const s = m.stats;
  if (m.stateMs < METERS_MS || m.newsMs < METERS_MS) return true;
  if (m.battery < BATTERY_LOW) return true;
  return s.fullness < MOOD_LOW || s.affection < MOOD_LOW || s.ego < MOOD_LOW;
}

/**
 * The idle screen's meters, two down each side of the pet: fullness and
 * affection on the left, ego and the battery on the right. A low meter
 * keeps its icon and flashes its last segment.
 */
export function drawMeters(fb: FrameBuffer, m: PetModel, view: View): void {
  const on = pulseOn(view);
  const s = m.stats;
  const low = (v: number): boolean => on && v < MOOD_LOW;
  const t = METER_TONES;
  const [lx = 1, rx = 72] = METER_X;
  const [y0 = 20, y1 = 50] = METER_Y;
  drawMeter(
    fb,
    EMOTES.iconFood,
    lx,
    y0,
    s.fullness,
    t.fullness,
    low(s.fullness),
  );
  drawMeter(
    fb,
    EMOTES.iconLove,
    lx,
    y1,
    s.affection,
    t.affection,
    low(s.affection),
  );
  drawMeter(fb, EMOTES.iconEgo, rx, y0, s.ego, t.ego, low(s.ego));
  const flat = m.battery < BATTERY_LOW;
  const tone = flat ? C.Red : m.plugged ? C.Mint : C.Green;
  drawMeter(fb, EMOTES.iconPower, rx, y1, m.battery, tone, on && flat);
  // The charge inside the little battery, in the bar's colour.
  rect(fb, rx + 2, y1 + 2, 3, 4, m.battery < 50 ? C.Off : tone);
  if (m.plugged && on) rect(fb, rx + 3, y1 + 3, 1, 2, C.White);
}

/** The two answer buttons: solid, the one under the cursor lit up. */
export function drawChoice(fb: FrameBuffer, m: PetModel): void {
  const choice = SCRIPTS[m.state].choice;
  if (!choice) return;
  const labels = [choice.yes, choice.no];
  // Both labels in one weight: bold when the longer one still fits.
  const bold = labels.every((l) => lineWidth(l, true) <= BUTTON_W - 3);
  const tints: readonly ColorIndex[] = [C.Yellow, C.Pink];
  for (let i = 0; i < 2; i++) {
    const x = BUTTON_X[i] ?? 2;
    const tint = tints[i] ?? C.Yellow;
    const label = labels[i] ?? "";
    const lit = m.cursor === i;
    const fill = lit ? tint : C.Slate;
    rect(fb, x + 1, CHOICE_Y, BUTTON_W - 2, BUTTON_H, fill);
    rect(fb, x, CHOICE_Y + 1, BUTTON_W, BUTTON_H - 2, fill);
    // One shade band along the foot, as on the pet.
    const foot = lit ? (DARKER[tint] ?? tint) : C.Night;
    rect(fb, x + 1, CHOICE_Y + BUTTON_H - 2, BUTTON_W - 2, 2, foot);
    rect(fb, x, CHOICE_Y + BUTTON_H - 3, 1, 2, foot);
    rect(fb, x + BUTTON_W - 1, CHOICE_Y + BUTTON_H - 3, 1, 2, foot);
    const ink = lit ? C.Off : tint;
    const tx = Math.round(x + BUTTON_W / 2 - lineWidth(label, bold) / 2);
    (bold ? textBold : textBig)(fb, label, tx, CHOICE_Y + 3, ink);
  }
}

/**
 * A battery lying on its side, 20 x 10 with its cap. `cells` of three are
 * filled in `fill`; the shell is drawn in `c`.
 */
export function drawBattery(
  fb: FrameBuffer,
  x: number,
  y: number,
  c: ColorIndex,
  cells: number,
  fill: ColorIndex,
): void {
  rect(fb, x + 1, y, 16, 10, c);
  rect(fb, x, y + 1, 18, 8, c);
  rect(fb, x + 2, y + 2, 14, 6, C.Off);
  rect(fb, x + 18, y + 3, 2, 4, c);
  for (let k = 0; k < cells; k++) rect(fb, x + 2 + k * 5, y + 2, 4, 6, fill);
}

/**
 * A speech bubble: a white plate around centred lines of ink text, its top
 * edge on row y, with a tail that points down at column `tailX`.
 */
export function drawBubble(
  fb: FrameBuffer,
  lines: readonly string[],
  cx: number,
  y: number,
  tailX: number,
): void {
  if (lines.length === 0) return;
  const wide = Math.max(...lines.map((l) => lineWidth(l)));
  const w = wide + 8;
  const h = lines.length * LINE_STEP + 4;
  const x = Math.max(2, Math.min(SCREEN - 2 - w, Math.round(cx - w / 2)));
  rect(fb, x + 1, y, w - 2, h, C.White);
  rect(fb, x, y + 1, w, h - 2, C.White);
  rect(fb, x + 2, y + h - 1, w - 4, 1, C.Silver);
  rect(fb, x + w - 1, y + 2, 1, h - 4, C.Silver);
  const tx = Math.max(x + 3, Math.min(x + w - 7, Math.round(tailX) - 2));
  for (let k = 0; k < 4; k++)
    rect(fb, tx + k, y + h + k - 1, 4 - k, 1, C.White);
  pset(fb, tx + 3, y + h - 1, C.White);
  lines.forEach((line, i) => {
    const lx = Math.round(x + w / 2 - lineWidth(line) / 2);
    textBig(fb, line, lx, y + 3 + i * LINE_STEP, C.Off);
  });
}

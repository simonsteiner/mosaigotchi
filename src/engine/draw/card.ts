// The full-screen text card: a few big words in the display font, each in
// one flat colour, and an optional smaller line below. A card builds a
// line at a time.

import { lineWidth, textBig, textDisplay, type FrameBuffer } from "../fb.ts";
import { wrap } from "../font.ts";
import {
  DISPLAY_COLS,
  DISPLAY_H,
  DISPLAY_STEP,
  DISPLAY_W,
} from "../fontDisplay.ts";
import { C } from "../palette.ts";
import { CARD_LINE_MS } from "../tuning.ts";
import { SCREEN, type ColorIndex, type PetModel } from "../types.ts";
import { CAPTION_COLS, LINE_STEP } from "./hud.ts";

const MID = SCREEN / 2;
/** The most lines of display text a card holds. */
const CARD_LINES = 4;
/** Rows between the big words and the smaller line under them. */
const TAIL_GAP = 5;

/** Pixel width of a line of display text. */
export function displayWidth(text: string): number {
  const n = [...text].length;
  return n === 0 ? 0 : n * (DISPLAY_W + 1) - 1;
}

/** One line of display text centred on column `cx`, its top on row y. */
export function drawWord(
  fb: FrameBuffer,
  text: string,
  cx: number,
  y: number,
  tone: ColorIndex,
): void {
  const x = Math.round(cx - displayWidth(text) / 2);
  textDisplay(fb, text, x, y, tone);
}

/** A card laid out whole: its lines, and the smaller ones under them. */
interface CardLayout {
  lines: string[];
  tails: string[];
  /** True when the lines are set in the display font. */
  headline: boolean;
}

/**
 * "A|B": A as the headline in the display font when its words fit eight
 * to a line and four lines (plain lines of twelve otherwise), B under it
 * in the caption font.
 */
function layoutCard(text: string): CardLayout {
  const [head = "", tail = ""] = text.split("|");
  let lines = wrap(head, DISPLAY_COLS);
  const cut = head.split(" ").some((w) => [...w].length > DISPLAY_COLS);
  const headline = !cut && lines.length <= CARD_LINES;
  if (!headline) lines = wrap(head, CAPTION_COLS);
  return { lines, tails: tail ? wrap(tail, CAPTION_COLS) : [], headline };
}

/** How many lines a card has, big and small together. */
export function cardLines(text: string): number {
  const card = layoutCard(text);
  return card.lines.length + card.tails.length;
}

/** How long the card on stage has been up, in ms. */
export function cardAge(m: PetModel): number {
  return m.stateMs - m.stage.bigAt;
}

/**
 * A text card, centred in the top `rows` rows. It builds: one line shows
 * at once and one more every CARD_LINE_MS of `age`. The card is laid out
 * whole first, so no line moves when the next arrives.
 */
export function drawCard(
  fb: FrameBuffer,
  text: string,
  tone: ColorIndex,
  age: number,
  rows: number = SCREEN,
): void {
  const { lines, tails, headline } = layoutCard(text);
  let left = 1 + Math.floor(Math.max(0, age) / CARD_LINE_MS);
  const step = headline ? DISPLAY_STEP : LINE_STEP;
  const headH = lines.length * step - (headline ? step - DISPLAY_H : 2);
  const tailH = tails.length > 0 ? TAIL_GAP + tails.length * LINE_STEP - 2 : 0;
  const top = Math.max(1, Math.round((rows - headH - tailH) / 2));
  let y = top;
  for (const line of lines) {
    if (left-- <= 0) return;
    if (headline) drawWord(fb, line, MID, y, tone);
    else textBig(fb, line, Math.round(MID - lineWidth(line) / 2), y, tone);
    y += step;
  }
  y = top + headH + TAIL_GAP;
  for (const line of tails) {
    if (left-- <= 0) return;
    textBig(fb, line, Math.round(MID - lineWidth(line) / 2), y, C.Mint);
    y += LINE_STEP;
  }
}

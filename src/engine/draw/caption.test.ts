// The caption and the pet never share a pixel. Every state is stepped
// through the real state machine and rendered for every starter pet and
// for the tallest look the parts can build, on foot and in a wheelchair.
// Each frame is compared with the same frame of a short pet of the same
// name and colour, whose head is nowhere near the text: the rows the
// caption stands on must come out the same, pixel for pixel.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../dialogue.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { EXAMPLES, LOOK_FIELDS, PLAIN_LOOK } from "../looks.ts";
import { createModel } from "../model.ts";
import { adopt, enter, preview, step } from "../petFsm.ts";
import { CHOICE_Y, TICK_MS } from "../tuning.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type Look,
  type PetModel,
  type PetStateId,
} from "../types.ts";
import {
  CAPTION_ROWS,
  CAPTION_Y,
  LINE_STEP,
  captionLines,
  drawLines,
  nameTone,
} from "./hud.ts";
import { petImage } from "./pet.ts";
import { createView, render, type View } from "./scene.ts";
import { GROUND, GROUND_MAX, standOf } from "./stage.ts";

const S = PetState;
const NAME = "WÄLDCHEN";
const ENV = { mic: 0, shaking: false, timeScale: 1 };
/** A state that waits for a touch is watched for this long. */
const WAIT_MS = 2600;

const ids = (key: keyof Look): string[] =>
  LOOK_FIELDS.find((f) => f.key === key)!.options.map((o) => o.id);

/** Rows from the top of the picture to the feet. */
function height(look: Look): number {
  const pet = petImage(look, "neutral", "stand");
  return pet.foot - pet.box.y0 + 1;
}

/** The tallest pet the parts can build, as it gets around. */
function tallest(mobility: Look["mobility"]): Look {
  let best: Look = { ...PLAIN_LOOK, mobility };
  let rows = 0;
  for (const species of ids("species")) {
    for (const hairStyle of ids("hairStyle")) {
      for (const headwear of ids("headwear")) {
        const look = {
          ...PLAIN_LOOK,
          species,
          hairStyle,
          headwear,
          mobility,
          top: "charcoal",
        } as Look;
        const h = height(look);
        if (h > rows) [best, rows] = [look, h];
      }
    }
  }
  return best;
}

const TALL = tallest("none");
const TALL_SEATED = tallest("wheelchair");
const CAST: readonly (readonly [string, Look])[] = [
  ...EXAMPLES.map((e) => [e.id, e.look] as const),
  ["tallest", TALL],
  ["tallest seated", TALL_SEATED],
];

/**
 * A short pet that writes its name in the same colour and gets around
 * the same way: bald and bare headed, so its picture ends well under any
 * caption. A plant keeps a leaf on its head whatever it wears, so a
 * person in a top of the leaf's colour stands in for it; `sameTop`
 * keeps the plant's own top instead, where the scene shows the wardrobe.
 */
function shortOf(look: Look, sameTop = false): Look {
  const base: Look = { ...PLAIN_LOOK, mobility: look.mobility, top: look.top };
  if (look.species !== "plant" || sameTop) return base;
  const tone = nameTone(look);
  for (const top of ids("top")) {
    const short = { ...base, top } as Look;
    if (nameTone(short) === tone) return short;
  }
  return assert.fail(`no top in the colour of ${look.hair} leaves`);
}

interface Run {
  m: PetModel;
  view: View;
  fb: FrameBuffer;
}

function start(look: Look, state: PetStateId): Run {
  const m = createModel(7);
  const out: Effect[] = [];
  enter(m, S.Adopt, out);
  if (state === S.Adopt) {
    preview(m, NAME, look);
  } else {
    adopt(m, NAME, look, out);
    m.awayMs = 3 * 3600 * 1000;
    m.plugged = state !== S.BatteryLow;
    enter(m, state, out);
    if (state === S.Visit) m.visitor = 0;
  }
  return { m, view: createView(), fb: createFb() };
}

function tick(r: Run, shaking: boolean): void {
  step(r.m, TICK_MS, [], { ...ENV, shaking }, []);
  render(r.fb, r.m, r.view, TICK_MS);
}

/** The rows the caption stands on this frame: [from, to). */
function captionRows(r: Run): readonly [number, number] {
  if (r.view.cap > 0) return [0, r.view.cap];
  const st = r.m.stage;
  if (!st.zoom || st.big) return [0, 0];
  // A close-up carries its caption on a strip under the face.
  const rows = captionLines(r.m) * LINE_STEP + 3;
  const to = SCRIPTS[r.m.state].choice ? CHOICE_Y - 1 : SCREEN;
  return [to - rows, to];
}

function lit(fb: Uint8Array, from: number, to: number): number {
  let n = 0;
  for (let i = from * SCREEN; i < to * SCREEN; i++) if (fb[i] !== 0) n++;
  return n;
}

/** One frame of a state: where its caption stood and what was there. */
interface Frame {
  ms: number;
  caption: string;
  from: number;
  to: number;
  rows: Uint8Array;
}

/** Plays one state for one look and keeps the caption's rows of each frame. */
function record(look: Look, state: PetStateId): Frame[] {
  const r = start(look, state);
  const ms = SCRIPTS[state].ms > 0 ? SCRIPTS[state].ms : WAIT_MS;
  const frames: Frame[] = [];
  for (let t = 0; t < ms; t += TICK_MS) {
    tick(r, state === S.Shake);
    if (r.m.state !== state) break;
    const [from, to] = captionRows(r);
    frames.push({
      ms: Math.round(t),
      caption: r.m.stage.caption,
      from,
      to,
      rows: r.fb.slice(from * SCREEN, to * SCREEN),
    });
  }
  return frames;
}

/** The stand-in's frames, kept: many looks share one. */
const SHORT = new Map<string, Frame[]>();

function recordShort(look: Look, state: PetStateId): Frame[] {
  // STYLE names nobody and draws the wardrobe's swatches by the top.
  const short = shortOf(look, state === S.Style);
  const key = [state, short.species, short.mobility, short.top].join(" ");
  let frames = SHORT.get(key);
  if (!frames) SHORT.set(key, (frames = record(short, state)));
  return frames;
}

/**
 * Plays one state for one look and compares the caption's rows of every
 * frame with its short stand-in's. Returns how many frames had text.
 */
function watch(id: string, look: Look, state: PetStateId): number {
  const mine = record(look, state);
  const plain = recordShort(look, state);
  assert.equal(mine.length, plain.length, `${id} in ${state}`);
  let texts = 0;
  mine.forEach((a, n) => {
    const b = plain[n]!;
    const where = `${id} in ${state} at ${a.ms} ms`;
    assert.equal(a.caption, b.caption, where);
    assert.deepEqual([a.from, a.to], [b.from, b.to], where);
    const at = a.rows.findIndex((c, i) => c !== b.rows[i]);
    if (at >= 0) {
      assert.fail(
        `${where}: the pet shares the caption's rows, first at ` +
          `(${at % SCREEN}, ${a.from + Math.floor(at / SCREEN)})`,
      );
    }
    if (lit(a.rows, 0, a.to - a.from) > 0) texts++;
  });
  return texts;
}

const STATES = Object.values(S) as PetStateId[];

test("the short stand-in is clear of the caption, so the comparison holds", () => {
  for (const [id, look] of CAST) {
    const short = shortOf(look);
    assert.ok(height(short) <= SCREEN - CAPTION_ROWS, id);
    assert.equal(standOf(short).ground, GROUND, id);
    // Its caption rows hold the text and nothing else.
    const r = start(short, S.Idle);
    tick(r, false);
    const only = createFb();
    drawLines(only, r.m, CAPTION_Y);
    assert.ok(r.view.cap >= CAPTION_ROWS, id);
    assert.ok(lit(only, 0, r.view.cap) > 40, `${id}: two lines of text`);
    assert.deepEqual(
      [...r.fb.subarray(0, r.view.cap * SCREEN)],
      [...only.subarray(0, r.view.cap * SCREEN)],
      id,
    );
  }
});

for (const [id, look] of CAST) {
  test(`no caption pixel shares a row with a pet pixel: ${id}`, () => {
    let frames = 0;
    for (const state of STATES) frames += watch(id, look, state);
    assert.ok(frames > 500, `${id}: only ${frames} captioned frames seen`);
  });
}

test("the adoption screen keeps its title and the name clear of the pet", () => {
  for (const [id, look] of CAST) {
    assert.ok(watch(id, look, S.Adopt) > 0, id);
    assert.equal(nameTone(shortOf(look)), nameTone(look), id);
    // And with no name typed yet, where the placeholder stands.
    const a = start(look, S.Adopt);
    const b = start(shortOf(look), S.Adopt);
    preview(a.m, "", look);
    preview(b.m, "", shortOf(look));
    tick(a, false);
    tick(b, false);
    assert.ok(a.view.cap > 0, id);
    assert.deepEqual(
      [...a.fb.subarray(0, a.view.cap * SCREEN)],
      [...b.fb.subarray(0, b.view.cap * SCREEN)],
      id,
    );
  }
});

test("a tall pet gives up its feet and the tip of its hat, never its head", () => {
  for (const [id, look] of CAST) {
    const pet = petImage(look, "neutral", "stand");
    const stand = standOf(look);
    assert.ok(stand.ground >= GROUND && stand.ground <= GROUND_MAX, id);
    // The top of the head itself (hair and hats reach above it).
    const head = stand.ground - (pet.foot - pet.top);
    assert.ok(head >= CAPTION_ROWS, `${id}: the head starts on row ${head}`);
    const rows = pet.foot - pet.box.y0 + 1;
    if (rows <= SCREEN - CAPTION_ROWS - (SCREEN - 1 - GROUND)) {
      assert.equal(stand.ground, GROUND, `${id} fits and stands whole`);
    }
  }
  // A wheelchair keeps three quarters of its wheels on the screen.
  const wheel = 28;
  const lost = standOf(TALL_SEATED).ground - (SCREEN - 1);
  assert.ok(lost * 4 <= wheel, `${lost} of ${wheel} wheel rows are off screen`);
});

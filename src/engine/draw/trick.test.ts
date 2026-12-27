// The trick has more than one way to go: a flip, a spin and a roll. The
// row of the run names the move, and the scene draws it. Each test steps
// the real engine and reads the frame.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../dialogue.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { fill } from "../model.ts";
import { enter, step } from "../petFsm.ts";
import { ENV, pet } from "../testKit.ts";
import { TICK_MS } from "../tuning.ts";
import { PetState, SCREEN, type PetModel } from "../types.ts";
import { CAPTION_ROWS } from "./hud.ts";
import { TRICK_MOVES, TRICK_MS } from "./play.ts";
import { createView, render } from "./scene.ts";
import { PET_CX } from "./stage.ts";

const S = PetState;
const ROWS = SCRIPTS[S.Trick].variants ?? [];

/** A pet about to do the trick of row `v`. */
function trick(v: number): PetModel {
  const m = pet();
  do enter(m, S.Trick, []);
  while (m.variant !== v);
  return m;
}

/** The box of everything drawn under the caption. */
function boxOf(fb: FrameBuffer) {
  const box = { x0: SCREEN, x1: -1, y0: SCREEN, y1: -1 };
  for (let y = CAPTION_ROWS; y < SCREEN; y++) {
    for (let x = 0; x < SCREEN; x++) {
      if (!fb[y * SCREEN + x]) continue;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    }
  }
  return box;
}

/** The pet's box at each tick of the move, by the name of the move. */
function watch(name: string) {
  const v = ROWS.findIndex((row) => row[0] === name);
  assert.ok(v >= 0, `no row does a ${name}`);
  const m = trick(v);
  const view = createView();
  const fb = createFb();
  const boxes: ReturnType<typeof boxOf>[] = [];
  const frames: FrameBuffer[] = [];
  for (let t = 0; t < TRICK_MS - TICK_MS; t += TICK_MS) {
    step(m, TICK_MS, [], ENV, []);
    render(fb, m, view, TICK_MS);
    boxes.push(boxOf(fb));
    frames.push(fb.slice());
  }
  return { boxes, frames };
}

const mid = (b: { x0: number; x1: number }): number => (b.x0 + b.x1) / 2;

test("every way of the trick names a move, and each move has a way", () => {
  assert.ok(ROWS.length >= 3);
  const named = ROWS.map((row) => row[0]!);
  for (const name of named) assert.ok(Object.hasOwn(TRICK_MOVES, name), name);
  assert.deepEqual([...new Set(named)].sort(), Object.keys(TRICK_MOVES).sort());
  // The caption says which one it was.
  ROWS.forEach((row, v) => {
    const m = trick(v);
    assert.equal(fill("{V0}", m), row[0]);
    assert.ok(m.stage.caption.endsWith(row[0]!), m.stage.caption);
  });
});

test("the flip is the one that leaves the floor, and turns once", () => {
  assert.ok(TRICK_MOVES.FLIP!.lift > 0);
  assert.equal(TRICK_MOVES.SPIN!.lift + TRICK_MOVES.ROLL!.lift, 0);
  const { boxes, frames } = watch("FLIP");
  for (const b of boxes) assert.ok(Math.abs(mid(b) - PET_CX) <= 4);
  // Once round: half way it is upside down, not upright again.
  const n = frames.length;
  assert.notDeepEqual(
    frames[Math.floor(0.05 * n)],
    frames[Math.floor(0.55 * n)],
  );
});

test("the spin turns twice where it stands", () => {
  const { boxes, frames } = watch("SPIN");
  for (const b of boxes) assert.ok(Math.abs(mid(b) - PET_CX) <= 4);
  // Twice round: the picture of the first quarter comes back in the fifth.
  const n = frames.length;
  const at = (p: number): FrameBuffer => frames[Math.floor(p * n)]!;
  assert.deepEqual(at(0.05), at(0.55));
  assert.notDeepEqual(at(0.05), at(0.3));
});

test("the roll comes in from the left and stops where the pet stands", () => {
  const { boxes } = watch("ROLL");
  // A wide pet starts against the screen's edge, never off it.
  assert.ok(boxes[0]!.x0 <= 2, `starts at column ${boxes[0]!.x0}`);
  assert.ok(mid(boxes[0]!) <= PET_CX - 8, `its middle at ${mid(boxes[0]!)}`);
  assert.ok(Math.abs(mid(boxes.at(-1)!) - PET_CX) <= 6);
  for (let i = 1; i < boxes.length; i++) {
    assert.ok(mid(boxes[i]!) >= mid(boxes[i - 1]!) - 6, "it never rolls back");
  }
});

test("every way ends in the same bow", () => {
  const bows = ROWS.map((_, v) => {
    const m = trick(v);
    const view = createView();
    const fb = createFb();
    for (let t = 0; t < TRICK_MS + 800; t += TICK_MS) {
      step(m, TICK_MS, [], ENV, []);
      render(fb, m, view, TICK_MS);
    }
    assert.equal(m.stage.pose, "cheer");
    return mid(boxOf(fb));
  });
  for (const x of bows) assert.ok(Math.abs(x - PET_CX) <= 6);
});

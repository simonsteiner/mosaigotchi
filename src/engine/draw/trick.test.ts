// The trick has more than one way to go: a flip, a spin and a roll. The
// row of the run names the move, and the scene draws it. Where the pet is
// at each moment is plain data (`trickAt`), checked here for every starter;
// the frames are read from the real engine, stepped.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../dialogue.ts";
import { EMOTES } from "../emotes.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { EXAMPLES } from "../looks.ts";
import { fill } from "../model.ts";
import { enter, step } from "../petFsm.ts";
import { ENV, pet } from "../testKit.ts";
import { TICK_MS } from "../tuning.ts";
import { PetState, SCREEN, type PetModel } from "../types.ts";
import { CAPTION_ROWS } from "./hud.ts";
import { TRICK_MOVES, TRICK_MS, trickAt, type TrickPose } from "./play.ts";
import { createView, render } from "./scene.ts";
import { PET_CX, groundOf } from "./stage.ts";

const S = PetState;
const ROWS = SCRIPTS[S.Trick].variants ?? [];

/** A pet about to do the trick of row `v`, with the look of a starter. */
function trick(v: number, look = EXAMPLES[0]!.look): PetModel {
  const m = pet();
  m.look = look;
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

/** The move `name` for one look: where the pet is and what is drawn. */
function watch(name: string, look = EXAMPLES[0]!.look) {
  const v = ROWS.findIndex((row) => row[0] === name);
  assert.ok(v >= 0, `no row does a ${name}`);
  const m = trick(v, look);
  const view = createView();
  const fb = createFb();
  const poses: TrickPose[] = [];
  const frames: FrameBuffer[] = [];
  for (let t = 0; t < TRICK_MS - TICK_MS; t += TICK_MS) {
    step(m, TICK_MS, [], ENV, []);
    render(fb, m, view, TICK_MS);
    poses.push(trickAt(m.look, m.stage.face, name, m.stateMs));
    frames.push(fb.slice());
  }
  return { poses, frames };
}

/** The quarter turns a move goes through, each named once, in order. */
function quarters(poses: readonly TrickPose[]): number[] {
  const out: number[] = [];
  for (const p of poses) if (out.at(-1) !== p.quarter) out.push(p.quarter);
  return out;
}

/** True when the frame has a pixel in column x, under the caption. */
function inColumn(fb: FrameBuffer, x: number): boolean {
  for (let y = CAPTION_ROWS; y < SCREEN; y++)
    if (fb[y * SCREEN + x]) return true;
  return false;
}

/** True when the frame has a pixel in row y. */
function inRow(fb: FrameBuffer, y: number): boolean {
  for (let x = 0; x < SCREEN; x++) if (fb[y * SCREEN + x]) return true;
  return false;
}

test("every way of the trick names a move, and each move has a way", () => {
  assert.ok(ROWS.length >= 3);
  const named = ROWS.map((row) => row[0]!);
  for (const name of named) assert.ok(Object.hasOwn(TRICK_MOVES, name), name);
  assert.deepEqual([...new Set(named)].sort(), Object.keys(TRICK_MOVES).sort());
  // The caption says which one it was, in the row's own word: no id of a
  // move is on the screen.
  ROWS.forEach((row, v) => {
    const m = trick(v);
    assert.equal(fill("{V1}", m), row[1]);
    assert.ok(m.stage.caption.endsWith(` A ${row[1]!}`), m.stage.caption);
    assert.ok(!m.stage.caption.includes(row[0]!), m.stage.caption);
  });
  // The bow comes when the move is over.
  const bow = SCRIPTS[S.Trick].beats.find((b) => b.pose === "cheer");
  assert.equal(bow?.at, TRICK_MS);
});

test("the picture is the pet where the pose says it is", () => {
  for (const name of Object.keys(TRICK_MOVES)) {
    for (const { look, name: who } of [EXAMPLES[0]!, EXAMPLES.at(-1)!]) {
      const { poses, frames } = watch(name, look);
      poses.forEach((p, i) => {
        const at = `${who}, ${name}, tick ${i}`;
        const fb = frames[i]!;
        // The box is tight: its edges that are on the screen are drawn on.
        if (p.left >= 0) assert.ok(inColumn(fb, p.left), `${at}: left`);
        if (p.right < SCREEN) assert.ok(inColumn(fb, p.right), `${at}: right`);
        // Its top row too, unless the edge cuts the pet: the row's pixels
        // may be in the part that is off the screen.
        if (p.top >= CAPTION_ROWS && p.left >= 0) {
          assert.ok(inRow(fb, p.top), `${at}: top`);
        }
        if (p.left > 0 && p.dust === null && p.left - 1 > p.mid - 17) {
          assert.ok(!inColumn(fb, p.left - 1), `${at}: left of it`);
        }
      });
    }
  }
});

test("the flip is the one that leaves the floor, and turns once", () => {
  assert.ok(TRICK_MOVES.flip.lift > 0);
  assert.equal(TRICK_MOVES.spin.lift + TRICK_MOVES.roll.lift, 0);
  for (const { look, name } of EXAMPLES) {
    const { poses } = watch("flip", look);
    assert.deepEqual(quarters(poses), [0, 1, 2, 3], name);
    for (const p of poses) {
      assert.equal(p.mid, PET_CX, `${name}: it stays where it stands`);
      assert.equal(p.dust, null, name);
      // Lying in the air, it is wider than tall.
      const wide = p.right - p.left > p.bottom - p.top;
      assert.equal(wide, p.quarter % 2 === 1, `${name}: quarter ${p.quarter}`);
    }
    assert.ok(Math.max(...poses.map((p) => p.lift)) > 6, name);
  }
});

test("the spin turns twice where it stands", () => {
  for (const { look, name } of EXAMPLES) {
    const { poses } = watch("spin", look);
    assert.deepEqual(quarters(poses), [0, 1, 2, 3, 4, 5, 6, 7], name);
    for (const p of poses) {
      assert.equal(p.mid, PET_CX, name);
      assert.equal(p.lift, 0, name);
      assert.equal(p.dust, null, name);
    }
  }
  // Twice round: the picture of the first quarter comes back in the fifth.
  const { frames } = watch("spin");
  const n = frames.length;
  const at = (p: number): FrameBuffer => frames[Math.floor(p * n)]!;
  assert.deepEqual(at(0.05), at(0.55));
  assert.notDeepEqual(at(0.05), at(0.3));
});

test("the roll comes in from the left and never rolls back", () => {
  for (const { look, name } of EXAMPLES) {
    const { poses } = watch("roll", look);
    assert.deepEqual(quarters(poses), [0, 1, 2, 3], name);
    const first = poses[0]!;
    const last = poses.at(-1)!;
    assert.ok(first.mid <= PET_CX - 30, `${name} starts at ${first.mid}`);
    assert.ok(Math.abs(last.mid - PET_CX) <= 2, `${name} ends at ${last.mid}`);
    for (let i = 1; i < poses.length; i++) {
      const back = poses[i - 1]!.mid - poses[i]!.mid;
      assert.ok(back <= 0, `${name} goes back ${back} at tick ${i}`);
    }
    // Something of the pet is on the screen from the first frame on.
    for (const p of poses) assert.ok(p.right >= 16, `${name}: ${p.right}`);
  }
});

test("a rolling pet lies on the floor, with its shadow and its dust", () => {
  const puff = EMOTES.puff;
  for (const { look, name } of EXAMPLES) {
    const { poses, frames } = watch("roll", look);
    let dusty = 0;
    poses.forEach((p, i) => {
      const at = `${name}, tick ${i}`;
      assert.equal(p.bottom, p.floor, `${at}: it rests on the floor`);
      if (p.quarter === 0) assert.equal(p.floor, groundOf(look), at);
      assert.equal(p.dust !== null, p.quarter % 2 === 1, at);
      if (p.dust === null) return;
      dusty++;
      // Lying, the floor is one the screen has: the shadow shows.
      assert.ok(p.floor <= SCREEN - 2, `${at}: floor ${p.floor}`);
      assert.ok(inRow(frames[i]!, p.floor), `${at}: no shadow`);
      // And all of the dust is on the screen, at the pet's tail end.
      assert.ok(p.dust >= 0 && p.dust + puff.w <= SCREEN, `${at}: ${p.dust}`);
      assert.ok(p.dust <= Math.max(0, p.left), `${at}: dust ahead of it`);
      const y = p.floor - 1;
      const row = frames[i]!.slice(
        y * SCREEN + p.dust,
        y * SCREEN + p.dust + puff.w,
      );
      assert.ok(
        row.some((c) => c !== 0),
        `${at}: no dust drawn`,
      );
    });
    assert.ok(dusty > 4, name);
  }
});

const mid = (b: { x0: number; x1: number }): number => (b.x0 + b.x1) / 2;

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

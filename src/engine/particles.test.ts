// The two effects that fill more of the screen than a stream beside the
// head: rain over the whole width, which ends on the floor, and the marks
// that come and go around a busy pet. The pool is 48 particles; these
// tests hold that the rain never needs more.

import assert from "node:assert/strict";
import { test } from "node:test";

import { createView, render, type View } from "./draw/scene.ts";
import { EMOTES } from "./emotes.ts";
import { createFb, type FrameBuffer } from "./fb.ts";
import { PLAIN_LOOK } from "./looks.ts";
import { createModel } from "./model.ts";
import {
  GLYPHS,
  clearParticles,
  createParticles,
  drawParticles,
  emitFx,
  stepParticles,
  type Particles,
} from "./particles.ts";
import { adopt, enter, step } from "./petFsm.ts";
import { REACTION_MS, TICK_MS } from "./tuning.ts";
import { PetState, SCREEN, type FxId, type PetModel } from "./types.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };
const OX = 40;
const OY = 36;
const FLOOR = 77;
/** A caption of two lines ends above this row. */
const CAP = 17;

interface Seen {
  /** The most particles in the air at once. */
  most: number;
  /** Every frame drawn, in order. */
  frames: FrameBuffer[];
}

/** Runs one effect for `ms` at the engine's tick and keeps every frame. */
function run(fx: FxId, ms: number, p: Particles = createParticles()): Seen {
  const seen: Seen = { most: 0, frames: [] };
  for (let t = 0; t < ms; t += TICK_MS) {
    emitFx(p, fx, TICK_MS, OX, OY, FLOOR);
    stepParticles(p, TICK_MS);
    const fb = createFb();
    drawParticles(fb, p, CAP);
    seen.frames.push(fb);
    seen.most = Math.max(seen.most, p.list.filter((q) => q.life > 0).length);
  }
  return seen;
}

/** Lit pixels of row `y`, as the columns they are in. */
function rowOf(fb: FrameBuffer, y: number): number[] {
  const xs: number[] = [];
  for (let x = 0; x < SCREEN; x++) if (fb[y * SCREEN + x]) xs.push(x);
  return xs;
}

function pet(state: (typeof S)[keyof typeof S]): PetModel {
  const m = createModel(7);
  adopt(m, "MIRA", PLAIN_LOOK, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

test("rain leaves room in the pool, however long it falls", () => {
  const p = createParticles();
  const seen = run("rain", 20_000, p);
  assert.ok(seen.most >= 12, `only ${seen.most} drops: that is a drizzle`);
  assert.ok(seen.most <= p.list.length - 8, `${seen.most} of ${p.list.length}`);
});

test("rain falls across the whole width and stays under the caption", () => {
  const { frames } = run("rain", 6000);
  const cols = new Set<number>();
  for (const fb of frames) {
    for (let y = 0; y < CAP; y++) assert.deepEqual(rowOf(fb, y), []);
    for (let y = CAP; y < FLOOR - 2; y++)
      rowOf(fb, y).forEach((x) => cols.add(x));
  }
  for (let x = 2; x < SCREEN - 2; x++) assert.ok(cols.has(x), `column ${x}`);
});

test("a drop ends on the floor, with a splash of one frame", () => {
  const p = createParticles();
  // A drop that has landed lies still on the floor row.
  const landed = () =>
    p.list.map((q) => q.life > 0 && q.vy === 0 && q.y === FLOOR);
  let was = landed();
  let splashes = 0;
  for (let t = 0; t < 6000; t += TICK_MS) {
    emitFx(p, "rain", TICK_MS, OX, OY, FLOOR);
    stepParticles(p, TICK_MS);
    const fb = createFb();
    drawParticles(fb, p, CAP);
    for (let y = FLOOR + 1; y < SCREEN; y++) {
      assert.deepEqual(rowOf(fb, y), [], `rain under the floor, row ${y}`);
    }
    const now = landed();
    now.forEach((on, i) => {
      if (!on) return;
      splashes++;
      assert.equal(was[i], false, "a splash stood for two frames");
      // It is drawn where the drop came down, and wider than a drop.
      const x = Math.round(p.list[i]!.x);
      // The wind takes some drops off the left edge before they land.
      if (x < 2 || x > SCREEN - 3) return;
      const lit = rowOf(fb, FLOOR - 1).filter((c) => Math.abs(c - x) <= 2);
      assert.ok(lit.includes(x - 2) && lit.includes(x + 2), `at ${x}`);
    });
    was = now;
  }
  assert.ok(splashes > 100, `${splashes} splashes in six seconds`);
});

test("rain ends with its effect, at once, and a new scene clears the air", () => {
  const p = createParticles();
  run("rain", 2000, p);
  // No drop is left to land on a floor that is gone.
  const after = run("none", TICK_MS, p);
  assert.equal(p.list.filter((q) => q.life > 0).length, 0);
  assert.ok(after.frames[0]!.every((c) => c === 0));
  // Anything else that is in the air stays there.
  run("confetti", 300, p);
  run("none", TICK_MS, p);
  assert.ok(p.list.filter((q) => q.life > 0).length > 0);
  clearParticles(p);
  run("rain", 500, p);
  clearParticles(p);
  assert.equal(p.list.filter((q) => q.life > 0).length, 0);
});

test("the marks are sprites of our own, small, at least four", () => {
  assert.ok(GLYPHS.length >= 4 && GLYPHS.length <= 5);
  const all = Object.values(EMOTES);
  const seen = new Set<string>();
  for (const g of GLYPHS) {
    assert.ok(all.includes(g), "a mark that is no emote");
    assert.ok(g.w <= 5 && g.h <= 7, `${g.w} x ${g.h}`);
    seen.add(`${g.w}:${g.data.join(",")}`);
  }
  assert.equal(seen.size, GLYPHS.length, "two marks look alike");
});

test("the marks come and go on both sides of the head, never over it", () => {
  const seen = run("glyphs", 8000);
  assert.ok(seen.most >= 2 && seen.most <= 6, `${seen.most} marks at once`);
  let left = 0;
  let right = 0;
  for (const fb of seen.frames) {
    for (let y = 0; y < SCREEN; y++) {
      for (const x of rowOf(fb, y)) {
        assert.ok(y >= CAP, `a mark in the caption, row ${y}`);
        assert.ok(Math.abs(x - OX) >= 24, `a mark over the face, column ${x}`);
        if (x < OX) left++;
        else right++;
      }
    }
  }
  assert.ok(left > 200 && right > 200, `${left} left, ${right} right`);
});

test("every mark shows, in more than one colour, and no two overlap", () => {
  const p = createParticles();
  const shapes = new Set<number>();
  const tones = new Set<number>();
  for (let t = 0; t < 20_000; t += TICK_MS) {
    emitFx(p, "glyphs", TICK_MS, OX, OY, FLOOR);
    stepParticles(p, TICK_MS);
    const up = p.list.filter((q) => q.life > 0);
    for (const q of up) {
      shapes.add(q.frame);
      tones.add(q.c);
      for (const o of up) {
        if (o === q) continue;
        // A mark is at most 5 x 7.
        const apart = Math.abs(o.x - q.x) >= 6 || Math.abs(o.y - q.y) >= 8;
        assert.ok(apart, `two marks at ${q.x}, ${q.y}`);
      }
    }
  }
  assert.equal(shapes.size, GLYPHS.length);
  assert.ok(tones.size >= 2);
});

test("it rains on the goodbye, from the walk to the note", () => {
  const m = pet(S.Leaving);
  const view = createView();
  const fb = createFb();
  const tick = () => {
    step(m, TICK_MS, [], ENV, []);
    render(fb, m, view, TICK_MS);
  };
  tick();
  assert.equal(m.stage.fx, "none", "the reaction card stands in dry air");
  while (m.stateMs < REACTION_MS + 1500) tick();
  assert.equal(m.stage.fx, "rain");
  assert.ok(view.parts.list.filter((q) => q.life > 0).length >= 12);
  // The caption's band is as dry as it is with no rain in the air.
  assert.ok(view.cap >= CAP);
  for (let y = 0; y < view.cap; y++) {
    assert.deepEqual(rowOf(fb, y), dryRow(m, view, y), `row ${y}`);
  }
  while (m.stateMs < 7700 + 2 * TICK_MS) tick();
  assert.ok(m.stage.big.startsWith("KEEP"));
  assert.equal(m.stage.fx, "none");
  assert.equal(view.parts.list.filter((q) => q.life > 0).length, 0);
});

/** Row `y` of the same frame drawn with no particles in the air. */
function dryRow(m: PetModel, view: View, y: number): number[] {
  const dry = createView();
  dry.t = view.t;
  dry.band = view.band;
  dry.last = m.state;
  const fb = createFb();
  render(fb, m, dry, 0);
  return rowOf(fb, y);
}

test("the marks float while the deploy is going well, the sweat after", () => {
  const m = pet(S.Deploy);
  assert.equal(m.stage.fx, "glyphs");
  for (let t = 0; t < 1600; t += TICK_MS) step(m, TICK_MS, [], ENV, []);
  assert.equal(m.stage.fx, "sweat");
});

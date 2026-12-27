// The idle screen is bare: the pet and its mood line. The four meters
// show for a while after a scene, which is what moves them, and for as
// long as a need or the battery is low.

import assert from "node:assert/strict";
import { test } from "node:test";

import { createFb, type FrameBuffer } from "../fb.ts";
import { PLAIN_LOOK } from "../looks.ts";
import { createModel } from "../model.ts";
import { adopt, enter, step } from "../petFsm.ts";
import { BATTERY_LOW, METERS_MS, MOOD_LOW, TICK_MS } from "../tuning.ts";
import { PetState, SCREEN, type PetModel } from "../types.ts";
import { METER_X, METER_Y, metersShow } from "./hud.ts";
import { createView, render } from "./scene.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };

/** A content pet, idle, off the charger, with no gag about to start. */
function pet(): PetModel {
  const m = createModel(7);
  adopt(m, "MIRA", PLAIN_LOOK, []);
  m.stats = { fullness: 60, affection: 60, ego: 60 };
  m.battery = 60;
  enter(m, S.Idle, []);
  m.nextGagMs = Infinity;
  return m;
}

function frame(m: PetModel): FrameBuffer {
  const view = createView();
  view.t = 250 - TICK_MS;
  const fb = createFb();
  render(fb, m, view, TICK_MS);
  return fb;
}

/** Where two frames differ, as columns and rows. */
function diff(a: FrameBuffer, b: FrameBuffer): { xs: number[]; ys: number[] } {
  const xs = new Set<number>();
  const ys = new Set<number>();
  a.forEach((c, i) => {
    if (c === b[i]) return;
    xs.add(i % SCREEN);
    ys.add(Math.floor(i / SCREEN));
  });
  return { xs: [...xs].sort((p, q) => p - q), ys: [...ys] };
}

test("the meters show after a scene and then leave the pet alone", () => {
  const m = pet();
  assert.equal(metersShow(m), true, "fresh from a scene");
  const fresh = frame(m);
  m.stateMs = METERS_MS + 1;
  assert.equal(metersShow(m), false);
  const bare = frame(m);
  // What went is the four meters, beside the pet, and nothing else.
  const d = diff(fresh, bare);
  assert.ok(d.xs.length > 0);
  const [lx = 0, rx = 0] = METER_X;
  for (const x of d.xs) assert.ok(x < lx + 8 || x >= rx, `column ${x}`);
  for (const y of d.ys) assert.ok(y >= (METER_Y[0] ?? 0), `row ${y}`);
  // It stays bare however long nothing happens.
  m.stateMs = METERS_MS * 50;
  assert.deepEqual(frame(m), bare);
});

test("a low need or a low battery keeps the meters up", () => {
  const stale = (change: (m: PetModel) => void): boolean => {
    const m = pet();
    m.stateMs = METERS_MS * 3;
    change(m);
    return metersShow(m);
  };
  assert.equal(
    stale(() => {}),
    false,
  );
  assert.equal(
    stale((m) => (m.stats.fullness = MOOD_LOW - 1)),
    true,
  );
  assert.equal(
    stale((m) => (m.stats.affection = MOOD_LOW - 1)),
    true,
  );
  assert.equal(
    stale((m) => (m.stats.ego = MOOD_LOW - 1)),
    true,
  );
  assert.equal(
    stale((m) => (m.battery = BATTERY_LOW - 1)),
    true,
  );
  assert.equal(
    stale((m) => (m.stats.fullness = MOOD_LOW)),
    false,
  );
});

test("a touch brings the meters back", () => {
  const m = pet();
  for (let t = 0; t < METERS_MS + 500; t += TICK_MS)
    step(m, TICK_MS, [], ENV, []);
  assert.equal(m.state, S.Idle);
  assert.equal(metersShow(m), false);
  step(m, TICK_MS, [{ type: "tap", x: 40, y: 40 }], ENV, []);
  assert.notEqual(m.state, S.Idle, "the tap started a scene");
  for (let t = 0; t < 20_000 && m.state !== S.Idle; t += TICK_MS) {
    step(m, TICK_MS, [], ENV, []);
  }
  assert.equal(m.state, S.Idle);
  assert.equal(metersShow(m), true);
  assert.ok(METERS_MS >= 3000 && METERS_MS <= 6000);
});

test("only the idle screen has meters", () => {
  const m = pet();
  enter(m, S.Dizzy, []);
  m.stats.fullness = 5;
  const low = frame(m);
  m.stats.fullness = 90;
  assert.deepEqual(frame(m), low);
});

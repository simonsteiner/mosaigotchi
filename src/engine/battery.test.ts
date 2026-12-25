// The battery's rules that decide whether the device answers at all: a pet
// never moves in on a flat battery, any power wakes a dead screen, and a
// pet that begs for the cable still takes a touch.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { createModel } from "./model.ts";
import { restore, serialize } from "./persist.ts";
import { adopt, enter, step } from "./petFsm.ts";
import * as T from "./tuning.ts";
import {
  PetState,
  type Effect,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
} from "./types.ts";

const S = PetState;
const LOOK = EXAMPLES[0]!.look;
const stateOf = (m: PetModel): PetStateId => m.state;

/** Steps the model for `ms` of real time (at least one tick). */
function run(
  m: PetModel,
  ms: number,
  first: HardwareInputEvent[] = [],
): Effect[] {
  const out: Effect[] = [];
  const env = { mic: 0, shaking: false, timeScale: 1 };
  let inputs = first;
  for (let t = 0; t < ms || t === 0; t += T.TICK_MS) {
    step(m, T.TICK_MS, inputs, env, out);
    inputs = [];
  }
  return out;
}

/** A pet at home, off the charger, with no gag about to start. */
function pet(battery: number): PetModel {
  const m = createModel(1);
  adopt(m, "MIRA", LOOK, []);
  m.plugged = false;
  m.battery = battery;
  enter(m, S.Idle, []);
  m.nextGagMs = Infinity;
  return m;
}

test("a save with nobody home and a flat battery boots to a charged device", () => {
  // What the first version left behind: it drained the battery on the
  // adoption screen too, and nobody was told.
  const old = createModel(1);
  old.battery = 0;
  const m = restore(serialize(old, 0), 1000, 2);
  assert.equal(m.battery, 0, "the save is read as it is");

  run(m, SCRIPTS[S.Boot].ms + 100);
  assert.equal(stateOf(m), S.Adopt);
  assert.ok(m.battery >= T.START_BATTERY);

  assert.equal(adopt(m, "MIRA", LOOK, []), true);
  run(m, 20000);
  assert.notEqual(stateOf(m), S.Dead);
  assert.notEqual(stateOf(m), S.BatteryLow);
});

test("a pet that moves in while the boot card is still up gets a charge too", () => {
  // The creator is on the page from the first frame: Move in can come
  // before the adoption screen, which is where the battery is raised.
  for (const battery of [0, 8]) {
    const old = createModel(1);
    old.battery = battery;
    const m = restore(serialize(old, 0), 1000, 2);
    run(m, SCRIPTS[S.Boot].ms / 2);
    assert.equal(stateOf(m), S.Boot);

    assert.equal(adopt(m, "MIRA", LOOK, []), true);
    assert.ok(m.battery >= T.START_BATTERY, `from ${battery}`);
    run(m, 20000);
    assert.notEqual(stateOf(m), S.Dead);
    assert.notEqual(stateOf(m), S.BatteryLow);
  }
});

test("the next pet does not move in on what the last one left of the battery", () => {
  const m = pet(3);
  enter(m, S.Gone, []);
  run(m, 2000);
  // YES is the left answer: a new adoption.
  run(m, 0, [{ type: "tap", x: 20, y: 70 }]);
  assert.equal(stateOf(m), S.Adopt);
  assert.ok(m.battery >= T.START_BATTERY);

  adopt(m, "PIP", LOOK, []);
  run(m, 20000);
  assert.notEqual(stateOf(m), S.Dead);
  assert.notEqual(stateOf(m), S.BatteryLow);
});

test("waiting for a pet costs no battery, and a full one stays full", () => {
  const m = createModel(1);
  m.battery = 95;
  enter(m, S.Adopt, []);
  run(m, 60000);
  assert.equal(m.battery, 95);
});

/** The pet of pet(10) once it has started to beg. */
function begging(): PetModel {
  const m = pet(10);
  run(m, T.BATTERY_NAG_PAUSE_MS + 200);
  assert.equal(stateOf(m), S.BatteryLow);
  return m;
}

const alarms = (out: Effect[]): number =>
  out.filter((e) => e.kind === "sfx" && e.id === "alarm").length;

test("it begs at every speed of the lab's clock, and no gag gets in first", () => {
  for (const timeScale of [1, 10, 60]) {
    const m = pet(19);
    // The gag clock runs in scaled time: at 10x and 60x a gag is due
    // well before the pause, which is real time, is over.
    enter(m, S.Idle, []);
    const env = { mic: 0, shaking: false, timeScale };
    const seen = new Set<PetStateId>();
    for (let t = 0; t < T.BATTERY_NAG_PAUSE_MS + 500; t += T.TICK_MS) {
      step(m, T.TICK_MS, [], env, []);
      seen.add(m.state);
    }
    assert.deepEqual([...seen], [S.Idle, S.BatteryLow], `at ${timeScale}x`);
  }
});

test("a dead device wakes as soon as its battery holds a charge", () => {
  const m = pet(0);
  run(m, 100);
  assert.equal(stateOf(m), S.Dead);
  run(m, 3000);
  assert.equal(stateOf(m), S.Dead, "no power, no screen");

  // The lab's battery slider; on the device, a swapped cell.
  m.battery = 60;
  run(m, 100);
  assert.equal(stateOf(m), S.Idle, "no cable, no scene of relief");
  assert.equal(m.plugged, false);
  assert.ok(m.battery > 59 && m.battery <= 60, "nothing was added to it");
});

test("the least charge wakes it, and it begs for the cable soon after", () => {
  const m = pet(0);
  run(m, 100);
  m.battery = 1;
  run(m, 100);
  assert.equal(stateOf(m), S.Idle);
  assert.ok(m.battery <= 1, "the cable's five percent is the cable's");
  run(m, T.BATTERY_NAG_PAUSE_MS + 200);
  assert.equal(stateOf(m), S.BatteryLow);
});

test("the cable wakes it with a scene, and an empty house stays empty", () => {
  const m = pet(0);
  run(m, 100);
  run(m, 0, [{ type: "usb", plugged: true }]);
  assert.equal(stateOf(m), S.Charged);
  assert.ok(m.battery >= 5);

  for (const wake of ["cable", "charge"]) {
    const gone = pet(50);
    enter(gone, S.Gone, []);
    gone.battery = 0;
    run(gone, 100);
    assert.equal(stateOf(gone), S.Dead);
    if (wake === "cable") gone.plugged = true;
    else gone.battery = 40;
    run(gone, 100);
    assert.equal(stateOf(gone), S.Gone, wake);
  }
});

test("a pet that begs for the cable still takes a pat, a boop and the menu", () => {
  const touches: [HardwareInputEvent, PetStateId][] = [
    [{ type: "rub", x: 40, y: 24 }, S.Pat],
    [{ type: "tap", x: 40, y: 40 }, S.Boop],
    [{ type: "swipe", step: 1 }, S.Menu],
  ];
  for (const [ev, want] of touches) {
    const m = begging();
    run(m, 1500);
    run(m, 0, [ev]);
    assert.equal(stateOf(m), want, ev.type);
  }
});

test("after the boop it begs again, until the cable goes in", () => {
  const m = begging();
  run(m, 0, [{ type: "tap", x: 40, y: 40 }]);
  assert.equal(stateOf(m), S.Boop);
  run(m, SCRIPTS[S.Boop].ms + T.BATTERY_NAG_PAUSE_MS + 500);
  assert.equal(stateOf(m), S.BatteryLow);
  run(m, 0, [{ type: "usb", plugged: true }]);
  run(m, 200);
  assert.notEqual(stateOf(m), S.BatteryLow);
});

test("touching a begging pet does not sound the alarm at every touch", () => {
  const m = begging();
  const out: Effect[] = [];
  // A tap a second for ten seconds: each boop ends in the idle pet, and
  // the next tap comes before it begs again.
  for (let i = 0; i < 10; i++) {
    out.push(...run(m, 1000, [{ type: "tap", x: 40, y: 40 }]));
  }
  assert.equal(alarms(out), 0);
  // Left alone, it is back to begging, alarm and all.
  const later = run(m, T.BATTERY_NAG_PAUSE_MS + 1000);
  assert.equal(stateOf(m), S.BatteryLow);
  assert.equal(alarms(later), 1);
});

// The state machine's own life: boot and adoption, the decay of the needs,
// the gags the idle clock starts, the battery, and that a seed gives one
// run. Each test steps the pure engine at the real tick rate, so a pass
// here is a pass on the device. What a touch does is in scenes.test.ts.

import assert from "node:assert/strict";
import { test } from "node:test";

import { GAGS } from "./activities/index.ts";
import { SCRIPTS } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { addStats, createModel } from "./model.ts";
import { adopt, enter } from "./petFsm.ts";
import { LOOK, near, pet, run, stateOf, swipe, tap } from "./testKit.ts";
import * as T from "./tuning.ts";
import { PetState, type Effect, type PetStateId } from "./types.ts";

const S = PetState;

test("boot leads to adoption, idle, a welcome back or an empty house", () => {
  const fresh = createModel();
  const out = run(fresh, 2000);
  assert.equal(fresh.state, S.Adopt);
  assert.deepEqual(out[0], { kind: "tune", id: "boot" });

  const named = createModel();
  named.name = "MIRA";
  run(named, 2000);
  assert.equal(named.state, S.Idle);

  const away = createModel();
  away.name = "MIRA";
  away.awayMs = 2 * 60 * 1000;
  run(away, 2000);
  assert.equal(away.state, S.Return);
  assert.equal(away.stage.sub, "FOR 2 MIN");

  const left = createModel();
  left.name = "MIRA";
  left.left = true;
  run(left, 2000);
  assert.equal(left.state, S.Gone);
});

test("adopt cleans the name and refuses one with nothing to show", () => {
  const m = createModel();
  run(m, 2000);
  for (const bad of ["", "   ", "_#*", "<>~"]) {
    assert.equal(adopt(m, bad, LOOK, []), false);
    assert.equal(m.state, S.Adopt);
  }
  const out: Effect[] = [];
  assert.equal(adopt(m, "  mäx_9 ", EXAMPLES[1]!.look, out), true);
  assert.equal(m.name, "MÄX9");
  assert.deepEqual(m.look, EXAMPLES[1]!.look);
  assert.deepEqual(m.stats, T.START_STATS);
  assert.equal(m.state, S.Hello);
  assert.equal(m.stage.caption, "MÄX9 MOVED IN");
  assert.ok(out.some((e) => e.kind === "save"));
  const said = run(m, 5000, { until: (x) => x.state === S.Idle });
  assert.ok(said.some((e) => e.kind === "say" && e.text.includes("live here")));
  assert.equal(m.state, S.Idle);
});

test("stats decay at the tuned rates, scaled by the time scale", () => {
  for (const timeScale of [1, 10]) {
    const m = pet();
    m.stats = { fullness: 50, affection: 50, ego: 50 };
    run(m, 10000, { timeScale });
    const s = 10 * timeScale;
    // The run may end one tick past the ten seconds.
    const eps = 0.01 * timeScale;
    near(m.stats.fullness, 50 - T.DECAY_PER_S.fullness * s, eps);
    near(m.stats.affection, 50 - T.DECAY_PER_S.affection * s, eps);
    near(m.stats.ego, 50 - T.DECAY_PER_S.ego * s, eps);
  }
});

test("stats never leave 0 to 100", () => {
  const m = pet();
  m.stats = { fullness: 0.5, affection: 0.5, ego: 0.5 };
  run(m, 20000, { timeScale: 60 });
  assert.deepEqual(m.stats, { fullness: 0, affection: 0, ego: 0 });
  addStats(m, { fullness: 500, affection: 500, ego: 500 });
  assert.deepEqual(m.stats, { fullness: 100, affection: 100, ego: 100 });
});

test("nothing decays while nobody is home or the screen is off", () => {
  const adoptScreen = createModel();
  run(adoptScreen, 2000);
  run(adoptScreen, 10000, { timeScale: 60 });
  assert.deepEqual(adoptScreen.stats, T.START_STATS);

  const gone = pet(S.Gone);
  const before = { ...gone.stats };
  run(gone, 10000, { timeScale: 60 });
  assert.equal(gone.state, S.Gone);
  assert.deepEqual(gone.stats, before);

  const dead = pet();
  dead.plugged = false;
  dead.battery = 0;
  run(dead, 0);
  assert.equal(dead.state, S.Dead);
  const stats = { ...dead.stats };
  run(dead, 10000, { timeScale: 60 });
  assert.deepEqual(dead.stats, stats);
});

test("a gag starts once the idle clock passes its mark, by its weight", () => {
  const m = pet();
  m.nextGagMs = 500;
  run(m, 400);
  assert.equal(m.state, S.Idle);
  run(m, 300);
  assert.notEqual(m.state, S.Idle);
  assert.equal(m.recentGags.at(-1), m.state);
  assert.ok(GAGS.some((g) => g.state === m.state));

  const seen = new Set<PetStateId>();
  for (let i = 0; i < 300; i++) {
    m.stats = { fullness: 50, affection: 50, ego: 50 };
    enter(m, S.Idle, []);
    m.nextGagMs = 0;
    run(m, 0);
    seen.add(m.state);
  }
  assert.ok(!seen.has(S.Gift), "a gift needs affection above the mark");
  assert.ok(!seen.has(S.Trick), "a trick needs every need above the mark");
  assert.equal(seen.size, GAGS.filter((g) => g.weight(m) > 0).length);

  let gifts = 0;
  for (let i = 0; i < 600; i++) {
    m.stats.affection = T.GIFT_AFFECTION + 10;
    enter(m, S.Idle, []);
    m.nextGagMs = 0;
    run(m, 0);
    if (stateOf(m) === S.Gift) gifts++;
  }
  // A gag stays out for GAG_MEMORY gags, so 100 would be every chance
  // taken. At the weight of a plain gag the gift comes 32 to 53 times.
  assert.ok(gifts > 60, `only ${gifts} gifts in 600 gags`);
});

test("the owner's own takes join the hot take gag", () => {
  const m = pet();
  m.takes = ["CATS ARE LIQUID"];
  const built = SCRIPTS[S.HotTake].variants?.length ?? 0;
  do enter(m, S.HotTake, []);
  while (m.variant !== built);
  const out = run(m, 1500);
  assert.equal(m.stage.big, "CATS ARE LIQUID");
  assert.ok(out.some((e) => e.kind === "say" && e.text === "CATS ARE LIQUID"));
});

test("the battery drains, nags below 20 percent and recovers on the charger", () => {
  const m = pet();
  m.plugged = false;
  m.battery = 50;
  run(m, 10000, { timeScale: 10 });
  near(m.battery, 50 - T.BATTERY_DRAIN_PER_S * 100);
  assert.equal(m.state, S.Idle);

  m.battery = T.BATTERY_LOW - 1;
  run(m, 0);
  assert.equal(m.state, S.BatteryLow);
  assert.equal(m.stage.caption, "19% BATTERY");
  run(m, 2 * SCRIPTS[S.BatteryLow].ms + 500);
  assert.equal(m.state, S.BatteryLow, "it nags until it is plugged in");

  const out = run(m, 0, { inputs: [{ type: "usb", plugged: true }] });
  assert.equal(m.plugged, true);
  assert.equal(m.state, S.Charged);
  assert.ok(out.some((e) => e.kind === "save"));
  const level = m.battery;
  run(m, SCRIPTS[S.Charged].ms + 100);
  assert.equal(m.state, S.Idle);
  near(m.battery, level + T.BATTERY_CHARGE_PER_S * 4.1, 0.1);
});

test("an empty battery switches the screen off until the cable goes in", () => {
  const m = pet();
  m.plugged = false;
  m.battery = 0.01;
  run(m, 1000);
  assert.equal(m.state, S.Dead);
  run(m, 0, { inputs: [tap(40, 40), swipe(1)] });
  run(m, 5000, { shaking: true });
  assert.equal(m.state, S.Dead);
  run(m, 0, { inputs: [{ type: "usb", plugged: true }] });
  assert.equal(m.state, S.Charged);
  assert.ok(m.battery >= 5);
});

test("the same seed and inputs give the same run", () => {
  const play = (seed: number): string => {
    const m = pet(S.Idle, seed);
    m.plugged = false;
    enter(m, S.Idle, []);
    const out: Effect[] = [];
    for (let i = 0; i < 40; i++) {
      const inputs =
        i % 7 === 3 ? [tap(16, 70)] : i % 5 === 0 ? [swipe(1)] : [];
      out.push(
        ...run(m, 3000, { inputs, timeScale: 10, shaking: i === 20, mic: 0.3 }),
      );
    }
    return JSON.stringify([m, out]);
  };
  assert.equal(play(7), play(7));
  assert.notEqual(play(7), play(8));
});

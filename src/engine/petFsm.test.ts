// The state machine end to end: every transition a touch, a sensor or the
// clock can cause, and the stat decay. Each test steps the pure engine at
// the real tick rate, so a pass here is a pass on the device.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MENU, SCRIPTS } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { addStats, createModel } from "./model.ts";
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

interface RunOpts {
  /** Delivered on the first tick only. */
  inputs?: HardwareInputEvent[];
  mic?: number;
  shaking?: boolean;
  timeScale?: number;
  /** Stops early once true. */
  until?: (m: PetModel) => boolean;
}

/** Steps the model for `ms` of real time (at least one tick). */
function run(m: PetModel, ms: number, o: RunOpts = {}): Effect[] {
  const out: Effect[] = [];
  const env = {
    mic: o.mic ?? 0,
    shaking: o.shaking ?? false,
    timeScale: o.timeScale ?? 1,
  };
  let inputs = o.inputs ?? [];
  for (let t = 0; t < ms || t === 0; t += T.TICK_MS) {
    step(m, T.TICK_MS, inputs, env, out);
    inputs = [];
    if (o.until?.(m)) break;
  }
  return out;
}

/** An adopted pet in `state`, on the charger, with no gag about to start. */
function pet(state: PetStateId = S.Idle, seed = 1): PetModel {
  const m = createModel(seed);
  adopt(m, "MIRA", LOOK, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

/**
 * The state as a plain read: an assert narrows `m.state` to one literal for
 * the rest of a test, and the type checker cannot see run() change it.
 */
const stateOf = (m: PetModel): PetStateId => m.state;
const ENV = { mic: 0, shaking: false, timeScale: 1 };
const tap = (x: number, y: number): HardwareInputEvent => ({
  type: "tap",
  x,
  y,
});
const swipe = (s: -1 | 1): HardwareInputEvent => ({ type: "swipe", step: s });
const rub: HardwareInputEvent = { type: "rub", x: 40, y: 10 };
const near = (a: number, b: number, eps = 0.05): void =>
  assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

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

test("a gag starts once the idle clock passes its mark, never twice in a row", () => {
  const m = pet();
  m.nextGagMs = 500;
  run(m, 400);
  assert.equal(m.state, S.Idle);
  run(m, 300);
  assert.notEqual(m.state, S.Idle);
  assert.equal(m.lastGag, m.state);
  assert.ok(T.GAGS.some((g) => g.state === m.state));

  const seen = new Set<PetStateId>();
  let last: PetStateId = m.state;
  for (let i = 0; i < 300; i++) {
    m.stats = { fullness: 50, affection: 50, ego: 50 };
    enter(m, S.Idle, []);
    m.nextGagMs = 0;
    run(m, 0);
    assert.notEqual(m.state, last, "the same gag ran twice in a row");
    last = m.state;
    seen.add(m.state);
  }
  assert.ok(!seen.has(S.Gift), "a gift needs affection above the mark");
  assert.ok(!seen.has(S.Trick), "a trick needs every need above the mark");
  assert.equal(seen.size, T.GAGS.filter((g) => g.weight(m) > 0).length);

  let gifts = 0;
  for (let i = 0; i < 100; i++) {
    m.stats.affection = T.GIFT_AFFECTION + 10;
    enter(m, S.Idle, []);
    m.nextGagMs = 0;
    run(m, 0);
    if (stateOf(m) === S.Gift) gifts++;
  }
  assert.ok(gifts > 10, `only ${gifts} gifts in 100 gags`);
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

test("idle: a tap boops, a swipe opens the menu", () => {
  const m = pet();
  const love = m.stats.affection;
  run(m, 0, { inputs: [tap(40, 40)] });
  assert.equal(m.state, S.Boop);
  near(m.stats.affection, love + 1);
  run(m, 800);
  assert.equal(m.state, S.Idle);
  run(m, 0, { inputs: [swipe(1)] });
  assert.equal(m.state, S.Menu);
});

test("the menu wraps, starts the item under the cursor, and times out", () => {
  const n = MENU.length;
  const m = pet(S.Menu);
  m.menu = 0;
  run(m, 0, { inputs: [swipe(-1)] });
  assert.equal(m.menu, n - 1);
  run(m, 0, { inputs: [swipe(1)] });
  assert.equal(m.menu, 0);
  run(m, 0, { inputs: [tap(5, 40)] });
  assert.equal(m.menu, n - 1);
  run(m, 0, { inputs: [tap(75, 40), tap(75, 40)] });
  assert.equal(m.menu, 1);
  assert.equal(m.state, S.Menu);
  run(m, 0, { inputs: [tap(40, 40)] });
  assert.equal(m.state, MENU[1]!.go);

  const idle = pet(S.Menu);
  run(idle, T.MENU_TIMEOUT_MS - 500);
  assert.equal(idle.state, S.Menu);
  run(idle, 1000);
  assert.equal(idle.state, S.Idle);
});

test("feeding fills the pet up and ends back in idle", () => {
  const m = pet(S.Feed);
  m.stats.fullness = 40;
  const out = run(m, 10000, { until: (x) => x.state === S.Idle });
  assert.equal(m.state, S.Idle);
  near(m.stats.fullness, 40 + T.SNACK_FULLNESS, 1);
  assert.ok(out.some((e) => e.kind === "sfx" && e.id === "crunch"));

  const greedy = pet(S.Feed);
  greedy.stats.fullness = 10;
  run(greedy, 0, { inputs: [tap(40, 40), tap(40, 40), tap(40, 40)] });
  assert.equal(greedy.snacks.filter((y) => y >= 0).length, 3);
  run(greedy, 10000, { until: (x) => x.state === S.Idle });
  near(greedy.stats.fullness, 10 + 3 * T.SNACK_FULLNESS, 1);

  const full = pet(S.Feed);
  full.stats.fullness = 95;
  run(full, 1500);
  near(full.stats.fullness, 100, 0.5);
  assert.equal(full.stage.caption, "MIRA IS A BALLOON");
});

test("rubbing pats the pet until the rubbing stops", () => {
  const m = pet();
  const love = m.stats.affection;
  run(m, 0, { inputs: [rub] });
  assert.equal(m.state, S.Pat);
  for (let i = 0; i < 10; i++) run(m, 200, { inputs: [rub] });
  assert.equal(m.state, S.Pat);
  assert.ok(m.stats.affection > love + 5);
  run(m, T.PAT_END_MS + 100);
  assert.equal(m.state, S.PatEnd);
  run(m, 0, { inputs: [rub] });
  assert.equal(m.state, S.Pat, "a rub during the tail starts a new pat");
  run(m, 5000, { until: (x) => x.state === S.Idle });
  assert.equal(m.state, S.Idle);
});

test("the joke's verdict moves the ego", () => {
  const yes = pet(S.JokeAsk);
  yes.stats.ego = 50;
  run(yes, 0, { inputs: [tap(16, 70)] });
  assert.equal(yes.state, S.JokeYes);
  near(yes.stats.ego, 70);

  const no = pet(S.JokeAsk);
  no.stats.ego = 50;
  run(no, 0, { inputs: [tap(64, 70)] });
  assert.equal(no.state, S.JokeNo);
  near(no.stats.ego, 30);
  // One word fills the screen first; the pet wilts when it is gone.
  assert.notEqual(no.stage.big, "");
  assert.equal(no.stage.pose, "stand");
  const fell = run(no, 1000);
  assert.equal(no.stage.big, "");
  assert.equal(no.stage.pose, "lie");
  assert.equal(no.stage.caption, "MIRA HAS WILTED");
  assert.ok(fell.some((e) => e.kind === "sfx" && e.id === "thud"));

  const cursor = pet(S.JokeAsk);
  run(cursor, 0, { inputs: [swipe(1)] });
  assert.equal(cursor.cursor, 1);
  run(cursor, 0, { inputs: [tap(40, 34)] });
  assert.equal(
    cursor.state,
    S.JokeNo,
    "a tap off the buttons takes the cursor",
  );

  const told = pet(S.JokeTell);
  run(told, SCRIPTS[S.JokeTell].ms + 100);
  assert.equal(told.state, S.JokeAsk);
});

test("a choice nobody answers takes its safe button", () => {
  const cases: [PetStateId, PetStateId][] = [
    [S.JokeAsk, S.JokeYes],
    [S.SpaceAsk, S.SpaceStay],
    [S.SpaceSure, S.SpaceStay],
  ];
  for (const [from, to] of cases) {
    const m = pet(from);
    run(m, T.CHOICE_TIMEOUT_MS - 1000);
    assert.equal(m.state, from);
    run(m, 1200);
    assert.equal(m.state, to);
  }
});

test("a sustained shake tumbles the pet, a blip does not", () => {
  const m = pet();
  for (let i = 0; i < 5; i++) {
    run(m, T.SHAKE_START_MS - 100, { shaking: true });
    run(m, 100);
  }
  assert.equal(m.state, S.Idle);

  run(m, T.SHAKE_START_MS + 100, { shaking: true });
  assert.equal(m.state, S.Shake);
  const buzz = run(m, 1000, { shaking: true });
  assert.equal(m.state, S.Shake);
  assert.ok(buzz.some((e) => e.kind === "buzz"));
  run(m, T.SHAKE_STOP_MS + 100);
  assert.equal(m.state, S.Dizzy);
  run(m, SCRIPTS[S.Dizzy].ms + 100);
  assert.equal(m.state, S.Idle);

  const stuck = pet();
  run(stuck, T.SHAKE_MAX_MS + 1000, { shaking: true });
  assert.equal(stuck.state, S.Dizzy, "a shake that never stops still ends");
  run(stuck, 1000, { shaking: true });
  assert.equal(stuck.state, S.Dizzy, "and the dizzy scene gets to play");

  const leaving = pet(S.Leaving);
  run(leaving, 1000, { shaking: true });
  assert.equal(leaving.state, S.Leaving);
});

test("blowing cools the soup; not blowing lets the pet eat it hot", () => {
  const m = pet(S.SoupBlow);
  m.stats.fullness = 20;
  assert.equal(m.heat, 1);
  assert.equal(m.stage.caption, "BLOW ON IT");
  run(m, T.SOUP_COOL_MS / 2, { mic: T.MIC_BLOW + 0.1 });
  near(m.heat, 0.5, 0.03);
  assert.equal(m.stage.caption, "STILL MAGMA");
  run(m, 500, { mic: T.MIC_BLOW - 0.05 });
  assert.ok(m.heat > 0.5, "a pause lets it warm up again");
  run(m, T.SOUP_COOL_MS, {
    mic: T.MIC_BLOW,
    until: (x) => x.state !== S.SoupBlow,
  });
  assert.equal(m.state, S.SoupDone);
  near(m.stats.fullness, 50, 1);

  const cold = pet(S.SoupBlow);
  run(cold, T.SOUP_TIMEOUT_MS - 500, { mic: 0.05 });
  assert.equal(cold.state, S.SoupBlow);
  run(cold, 1000, { mic: 0.05 });
  assert.equal(cold.state, S.SoupFail);

  const intro = pet(S.SoupIntro);
  run(intro, SCRIPTS[S.SoupIntro].ms + 100);
  assert.equal(intro.state, S.SoupBlow);
});

test("the display flips only while the microphone side is up", () => {
  for (const state of Object.values(S)) {
    const m = pet();
    enter(m, state, []);
    assert.equal(m.flip, state === S.SoupBlow, state);
  }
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

test("the breakup path ends in an empty house and a new adoption", () => {
  const m = pet(S.SpaceAsk);
  assert.equal(m.cursor, 1, "the cursor starts on NO");
  run(m, 0, { inputs: [tap(64, 70)] });
  assert.equal(m.state, S.SpaceStay);

  enter(m, S.SpaceAsk, []);
  run(m, 0, { inputs: [tap(16, 70)] });
  assert.equal(m.state, S.SpaceSure);
  assert.equal(m.cursor, 0, "the second question has STAY on the left");
  assert.equal(m.stage.zoom, true, "and asks with the face up close");
  run(m, 0, { inputs: [tap(64, 70)] });
  assert.equal(m.state, S.Leaving);
  const out = run(m, SCRIPTS[S.Leaving].ms + 100);
  assert.equal(m.state, S.Gone);
  assert.equal(m.left, true);
  assert.equal(m.name, "MIRA");
  assert.ok(
    out.some((e) => e.kind === "say" && e.text === "Keep the charger."),
  );

  run(m, 0, { inputs: [tap(64, 70)] });
  assert.equal(m.state, S.Gone, "NO keeps the house empty");
  run(m, 0, { inputs: [tap(16, 70)] });
  assert.equal(m.state, S.Adopt);
  assert.equal(m.name, "");
  assert.equal(m.left, false);
  assert.deepEqual(m.stats, T.START_STATS);
  assert.equal(adopt(m, "neu", EXAMPLES[2]!.look, []), true);
  assert.equal(m.state, S.Hello);
});

test("a double tap never answers two questions the same way to leave", () => {
  // The buttons swap sides from one question to the next: the second tap
  // of a double tap lands on the answer that changes nothing.
  for (const x of [16, 64]) {
    const m = pet(S.SpaceAsk);
    step(m, T.TICK_MS, [tap(x, 70)], ENV, []);
    step(m, T.TICK_MS, [tap(x, 70)], ENV, []);
    assert.equal(m.state, S.SpaceStay, `two taps at ${x}`);
  }
  const both = pet(S.SpaceAsk);
  step(both, T.TICK_MS, [tap(16, 70), tap(16, 70)], ENV, []);
  assert.equal(both.state, S.SpaceStay, "two taps in one tick");

  // The rule, for every question that leads to another one.
  const choices = Object.values(S).filter((s) => SCRIPTS[s].choice);
  let chains = 0;
  for (const from of choices) {
    const a = SCRIPTS[from].choice!;
    for (const side of ["yes", "no"] as const) {
      const to = side === "yes" ? a.onYes : a.onNo;
      const b = SCRIPTS[to].choice;
      if (!b || to === from) continue;
      assert.equal(b.safe, side, `${from} to ${to} on the ${side} side`);
      chains++;
    }
  }
  assert.ok(chains >= 1);
});

test("a gift and a visit each have more than one way to go", () => {
  const seen = (state: PetStateId, read: (m: PetModel) => string): number => {
    const m = pet();
    const found = new Set<string>();
    for (let i = 0; i < 80; i++) {
      enter(m, state, []);
      run(m, 2000);
      found.add(read(m));
    }
    return found.size;
  };
  const gifts = SCRIPTS[S.Gift].variants?.length ?? 0;
  assert.ok(gifts >= 3);
  assert.equal(
    seen(S.Gift, (m) => m.stage.prop),
    gifts,
    "each gift is a thing of its own",
  );
  const visits = SCRIPTS[S.Visit].variants?.length ?? 0;
  assert.ok(visits >= 3);
  assert.equal(
    seen(S.Visit, (m) => m.stage.caption),
    visits,
  );
  // The thing it holds is the thing it names.
  const m = pet();
  enter(m, S.Gift, []);
  assert.notEqual(m.stage.prop, "none");
  assert.ok(m.stage.caption.endsWith(m.stage.prop.toUpperCase()));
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

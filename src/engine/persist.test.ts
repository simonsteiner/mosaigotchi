// Saving and loading: a save comes back as the same pet, time away costs
// it what the same time awake would have, and anything that is not a valid
// save gives a fresh device instead of a half-restored pet.

import assert from "node:assert/strict";
import { test } from "node:test";

import { EXAMPLES, cleanName } from "./looks.ts";
import { createModel } from "./model.ts";
import { SCHEMA, cleanTakes, restore, serialize } from "./persist.ts";
import { step } from "./petFsm.ts";
import { AWAY_CAP_MS, DECAY_PER_S, START_STATS, TICK_MS } from "./tuning.ts";
import { PetState, type PetModel } from "./types.ts";

const T0 = 1_800_000_000_000;

function saved(): PetModel {
  const m = createModel(99);
  m.name = "BÄRLI";
  m.look = { ...EXAMPLES[3]!.look };
  m.stats = { fullness: 80, affection: 70, ego: 60 };
  m.battery = 42;
  m.plugged = true;
  m.takes = ["CATS ARE LIQUID", "SOCKS ARE A LIE"];
  m.state = PetState.Idle;
  return m;
}

/** A save with some fields replaced, to test what restore() refuses. */
function tampered(patch: Record<string, unknown>): string {
  return JSON.stringify({ ...JSON.parse(serialize(saved(), T0)), ...patch });
}

function isFresh(m: PetModel): void {
  assert.equal(m.state, PetState.Boot);
  assert.equal(m.name, "");
  assert.equal(m.left, false);
  assert.deepEqual(m.stats, START_STATS);
  assert.deepEqual(m.takes, []);
  assert.equal(m.awayMs, 0);
}

test("a save round-trips the pet and comes back booting", () => {
  const before = saved();
  const text = serialize(before, T0);
  assert.equal(JSON.parse(text).schema, SCHEMA);
  assert.equal(SCHEMA, 1);

  const m = restore(text, T0, 5);
  assert.equal(m.state, PetState.Boot);
  assert.equal(m.name, "BÄRLI");
  assert.deepEqual(m.look, before.look);
  assert.deepEqual(m.stats, before.stats);
  assert.equal(m.battery, 42);
  assert.equal(m.plugged, true);
  assert.equal(m.left, false);
  assert.deepEqual(m.takes, before.takes);
  assert.equal(m.seed, before.seed, "a restored pet keeps its own random run");
  assert.equal(m.awayMs, 0);
});

test("no save, or one that does not parse, gives a fresh device", () => {
  for (const text of [null, "", "{oops", "null", "42", "[]", '"hello"', "{}"]) {
    isFresh(restore(text, T0, 5));
  }
  assert.equal(restore(null, T0, 5).seed, 5);
});

test("a save of another schema or shape gives a fresh device", () => {
  const bad: Record<string, unknown>[] = [
    { schema: 2 },
    { schema: "1" },
    { name: 7 },
    { look: null },
    { look: { ...EXAMPLES[0]!.look, skin: 99 } },
    { look: { ...EXAMPLES[0]!.look, top: 1.5 } },
    { look: { ...EXAMPLES[0]!.look, hairStyle: "mullet" } },
    { stats: "lots" },
    { stats: { fullness: 1, affection: 2 } },
    { stats: { fullness: 1, affection: 2, ego: null } },
    { battery: "full" },
    { savedAt: null },
  ];
  for (const patch of bad) {
    isFresh(restore(tampered(patch), T0, 5));
  }
});

test("values a tampered save could carry are cleaned on the way in", () => {
  const m = restore(
    tampered({
      name: "mäx<script>alert(1)",
      stats: { fullness: 500, affection: -3, ego: 50 },
      battery: 900,
      plugged: "yes",
      takes: ["ok then", 7, "x".repeat(90), "", "a", "b", "c", "d"],
    }),
    T0,
    5,
  );
  assert.equal(m.name, cleanName("mäx<script>alert(1)"));
  assert.ok([...m.name].length <= 8);
  assert.deepEqual(m.stats, { fullness: 100, affection: 0, ego: 50 });
  assert.equal(m.battery, 100);
  assert.equal(m.plugged, false);
  assert.equal(m.takes.length, 5);
  assert.equal(m.takes[0], "OK THEN");
  assert.equal(m.takes[1], "X".repeat(40));
});

test("time away costs what the same time awake would", () => {
  const text = serialize(saved(), T0);
  const m = restore(text, T0 + 100_000, 5);
  assert.equal(m.awayMs, 100_000);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6);
  near(m.stats.fullness, 80 - DECAY_PER_S.fullness * 100);
  near(m.stats.affection, 70 - DECAY_PER_S.affection * 100);
  near(m.stats.ego, 60 - DECAY_PER_S.ego * 100);
  assert.equal(m.battery, 42, "the device was off: the battery did not move");
});

test("a long absence empties the needs but never goes below zero", () => {
  const week = 7 * 24 * 3600 * 1000;
  const m = restore(serialize(saved(), T0), T0 + week, 5);
  assert.ok(week > AWAY_CAP_MS);
  assert.equal(m.awayMs, week, "the welcome back line shows the real time");
  assert.deepEqual(m.stats, { fullness: 0, affection: 0, ego: 0 });
});

test("a clock that went backwards costs nothing", () => {
  const m = restore(serialize(saved(), T0), T0 - 3600_000, 5);
  assert.equal(m.awayMs, 0);
  assert.deepEqual(m.stats, { fullness: 80, affection: 70, ego: 60 });
});

test("a pet that left stays gone across a reload, and does not decay", () => {
  const gone = saved();
  gone.left = true;
  const m = restore(serialize(gone, T0), T0 + 3600_000, 5);
  assert.equal(m.left, true);
  assert.deepEqual(m.stats, gone.stats);
  const env = { mic: 0, shaking: false, timeScale: 1 };
  for (let t = 0; t < 2500; t += TICK_MS) step(m, TICK_MS, [], env, []);
  assert.equal(m.state, PetState.Gone);
});

test("a restored pet greets the owner only after a real absence", () => {
  const env = { mic: 0, shaking: false, timeScale: 1 };
  const boot = (awayMs: number): PetModel => {
    const m = restore(serialize(saved(), T0), T0 + awayMs, 5);
    for (let t = 0; t < 2500; t += TICK_MS) step(m, TICK_MS, [], env, []);
    return m;
  };
  assert.equal(boot(5_000).state, PetState.Idle);
  const back = boot(3 * 3600_000);
  assert.equal(back.state, PetState.Return);
  assert.equal(back.stage.sub, "FOR 3 H");
});

test("an unnamed device saves and restores as unnamed", () => {
  const m = restore(serialize(createModel(3), T0), T0 + 3600_000, 5);
  assert.equal(m.name, "");
  assert.deepEqual(m.stats, START_STATS, "nobody home: nothing to decay");
});

test("cleanTakes keeps up to five drawable lines of 40", () => {
  assert.deepEqual(cleanTakes(""), []);
  assert.deepEqual(cleanTakes(" \n\n  \n"), []);
  assert.deepEqual(cleanTakes("soup is wet\r\n\n  beds need belts  \n"), [
    "SOUP IS WET",
    "BEDS NEED BELTS",
  ]);
  assert.deepEqual(cleanTakes("naïve_take #1 😀"), ["NAVETAKE 1"]);
  assert.deepEqual(cleanTakes("ÄÖÜ sind ok"), ["ÄÖÜ SIND OK"]);
  const long = cleanTakes("ab ".repeat(40));
  assert.equal(long.length, 1);
  assert.ok(long[0]!.length <= 40);
  assert.equal(long[0], long[0]!.trim());
  assert.deepEqual(cleanTakes("1\n2\n3\n4\n5\n6\n7"), [
    "1",
    "2",
    "3",
    "4",
    "5",
  ]);
});

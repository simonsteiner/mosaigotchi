// The pet does not repeat itself: variant rows are dealt from a deck, a
// gag stays out for a while after it ran, and a pet left alone waits longer
// and longer before the next one. And it remembers: a state plays its
// special rows on certain runs, and a slight comes up again later. Stepped
// on the real state machine.

import assert from "node:assert/strict";
import { test } from "node:test";

import { GAGS } from "./activities/index.ts";
import { SCRIPTS } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { createModel, variantRows } from "./model.ts";
import { adopt, choose, enter, step } from "./petFsm.ts";
import * as T from "./tuning.ts";
import { PetState, type PetModel, type PetStateId } from "./types.ts";
import { DECK_MAX, dealVariant, nextGag, replaceTakes } from "./variety.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };
const entries = Object.entries(SCRIPTS) as [
  PetStateId,
  { variants?: unknown[] },
][];
const WITH_ROWS = entries.filter(([, s]) => (s.variants?.length ?? 0) > 1);

function pet(seed = 1): PetModel {
  const m = createModel(seed);
  adopt(m, "MIRA", EXAMPLES[0]!.look, []);
  m.plugged = true;
  enter(m, S.Idle, []);
  return m;
}

/** Steps until `done`, for at most `ms` of real time. */
function runUntil(
  m: PetModel,
  ms: number,
  done: (m: PetModel) => boolean,
  timeScale = 1,
): void {
  const env = { ...ENV, timeScale };
  for (let t = 0; t < ms && !done(m); t += T.TICK_MS) {
    step(m, T.TICK_MS, [], env, []);
  }
  assert.ok(done(m), `still in ${m.state} after ${ms} ms`);
}

/** Starts the next gag right away and returns it. */
function gag(m: PetModel): PetStateId {
  enter(m, S.Idle, []);
  m.nextGagMs = 0;
  step(m, T.TICK_MS, [], ENV, []);
  return m.state;
}

/** Enters `state` and plays `ms` of its script. */
function play(m: PetModel, state: PetStateId, ms: number): PetModel {
  enter(m, state, []);
  for (let t = 0; t < ms; t += T.TICK_MS) step(m, T.TICK_MS, [], ENV, []);
  assert.equal(m.state, state);
  return m;
}

/** The line on the sub band once the script has played `ms` of itself. */
const subAt = (m: PetModel, state: PetStateId, ms: number): string =>
  play(m, state, ms).stage.sub;

const weightOf = (m: PetModel, state: PetStateId): number =>
  GAGS.find((g) => g.state === state)!.weight(m);

test("a round deals every row once, and no row twice in a row", () => {
  assert.ok(WITH_ROWS.length >= 3);
  for (const seed of [1, 2, 3, 77]) {
    const m = pet(seed);
    m.takes = ["CATS ARE LIQUID", "SOCKS ARE A SCAM"];
    for (const [state] of WITH_ROWS) {
      const n = variantRows(m, state).length;
      const first = new Set<number>();
      for (let i = 0; i < n; i++) first.add(dealVariant(m, state));
      assert.equal(first.size, n, `${state}: a row came back early`);

      // Later rounds leave out the row the round before ended on.
      let last = -1;
      for (let round = 0; round < 6; round++) {
        const seen = new Set<number>();
        for (let i = 0; i < n - 1; i++) {
          const row = dealVariant(m, state);
          if (round > 0 || i > 0) {
            assert.notEqual(row, last, `${state}: twice in a row`);
          }
          last = row;
          seen.add(row);
        }
        assert.equal(seen.size, n - 1, `${state}: round ${round}`);
      }
    }
  }
});

test("a deck that changed size still deals a row that exists", () => {
  const m = pet();
  m.takes = ["A", "B", "C"];
  const n = variantRows(m, S.HotTake).length;
  for (let i = 0; i < n - 1; i++) enter(m, S.HotTake, []);
  m.takes = [];
  const built = SCRIPTS[S.HotTake].variants?.length ?? 0;
  for (let i = 0; i < 20; i++) {
    assert.ok(dealVariant(m, S.HotTake) < built);
  }
  m.dealt[S.HotTake] = -1;
  assert.ok(dealVariant(m, S.HotTake) < built);
  assert.equal(dealVariant(m, S.Idle), 0, "a state without rows");
});

test("no script has more rows than a deck can deal", () => {
  // The owner's takes (five at most) share the hot take's deck.
  for (const [state, script] of entries) {
    assert.ok((script.variants?.length ?? 0) + 5 <= DECK_MAX, state);
  }
});

test("a gag stays out while it is one of the last few", () => {
  for (const stats of [50, 90]) {
    const m = pet(stats);
    const played: PetStateId[] = [];
    for (let i = 0; i < 400; i++) {
      m.stats = { fullness: stats, affection: stats, ego: stats };
      const now = gag(m);
      assert.ok(
        !played.slice(-T.GAG_MEMORY).includes(now),
        `${now} came back after ${played.slice(-T.GAG_MEMORY).join(", ")}`,
      );
      played.push(now);
    }
    assert.deepEqual(m.recentGags, played.slice(-T.GAG_MEMORY));
    const open = GAGS.filter((g) => g.weight(m) > 0).length;
    assert.equal(new Set(played).size, open, "every open gag had a turn");
  }
});

test("with few gags open the memory shrinks instead of running dry", () => {
  const m = pet();
  const two = [S.Hiccup, S.Scroll].map((state) => ({ state, weight: () => 1 }));
  const played = Array.from({ length: 6 }, () => nextGag(m, two));
  // Fewer gags than the memory holds: they take turns.
  played.forEach((state, i) => {
    assert.equal(state, i % 2 === 0 ? played[0] : played[1]);
  });
  assert.deepEqual([played[0], played[1]].sort(), [S.Hiccup, S.Scroll]);
});

test("the owner's takes open a round, and a new take is the next one", () => {
  const m = pet();
  const built = SCRIPTS[S.HotTake].variants?.length ?? 0;
  replaceTakes(m, ["CATS ARE LIQUID", "SOCKS ARE A SCAM"]);
  const opening = [dealVariant(m, S.HotTake), dealVariant(m, S.HotTake)];
  assert.deepEqual(opening.sort(), [built, built + 1]);
  assert.ok(dealVariant(m, S.HotTake) < built, "then the built-in ones");

  // Typed into a slot this round already dealt: it is dealt again.
  replaceTakes(m, ["CATS ARE LIQUID", "MUGS ARE BOWLS"]);
  assert.ok(dealVariant(m, S.HotTake) >= built);
  assert.ok(dealVariant(m, S.HotTake) >= built);
  assert.ok(dealVariant(m, S.HotTake) < built);
});

test("a pet left alone waits longer before each gag, up to a limit", () => {
  const m = pet();
  const idle = (p: PetModel): boolean => p.state === S.Idle;
  const waits: number[] = [m.nextGagMs];
  for (let i = 0; i < T.GAG_SLOW_MAX + 3; i++) {
    // At ten times the speed; a gag nobody answers ends on its own.
    runUntil(m, 60_000, (p) => !idle(p), 10);
    runUntil(m, 120_000, idle, 10);
    waits.push(m.nextGagMs);
  }
  waits.forEach((wait, gags) => {
    const grown = 1 + T.GAG_SLOW_STEP * Math.min(gags, T.GAG_SLOW_MAX);
    assert.ok(wait >= T.GAG_MIN_MS * grown, `wait ${gags}: ${wait}`);
    assert.ok(
      wait <= (T.GAG_MIN_MS + T.GAG_SPREAD_MS) * grown,
      `wait ${gags}: ${wait}`,
    );
  });
  assert.equal(m.untouched, T.GAG_SLOW_MAX + 3);
});

test("a touch or a shake makes the pet lively again", () => {
  const lively = T.GAG_MIN_MS + T.GAG_SPREAD_MS;

  const m = pet();
  m.untouched = T.GAG_SLOW_MAX;
  step(m, T.TICK_MS, [{ type: "tap", x: 40, y: 40 }], ENV, []);
  assert.equal(m.untouched, 0);
  runUntil(m, 5000, (p) => p.state === S.Idle);
  assert.ok(m.nextGagMs <= lively, `after a boop: ${m.nextGagMs}`);

  m.untouched = T.GAG_SLOW_MAX;
  step(m, T.TICK_MS, [{ type: "usb", plugged: false }], ENV, []);
  assert.equal(m.untouched, T.GAG_SLOW_MAX, "the cable is not a touch");
  step(m, T.TICK_MS, [], { ...ENV, shaking: true }, []);
  assert.equal(m.untouched, 0);
});

test("the rocks are counted, and only the rocks", () => {
  const m = pet();
  const rocks: string[] = [];
  const others = new Set<string>();
  for (let i = 0; i < 200 && rocks.length < 11; i++) {
    const before = m.runs[S.Gift] ?? 0;
    enter(m, S.Gift, []);
    const counted = (m.runs[S.Gift] ?? 0) - before;
    assert.equal(counted, m.stage.prop === "rock" ? 1 : 0, m.stage.caption);
    if (counted) rocks.push(m.stage.caption);
    else others.add(m.stage.prop);
  }
  assert.equal(rocks.length, 11);
  assert.deepEqual([...others].sort(), ["key", "leaf", "sock"]);
  assert.equal(rocks[0], "MIRA FOUND A ROCK");
  assert.equal(rocks[1], "MIRA FOUND ROCK 2");
  assert.equal(rocks[2], "MIRA HAS 3 ROCKS");
  assert.equal(rocks[4], "MIRA HAS 5 ROCKS");
  assert.equal(rocks[9], "MIRA BUILT A WALL");
  // Between them the deck deals, and it does not play a special.
  const special = new Set(SCRIPTS[S.Gift].specials?.map((s) => s.row[1]));
  special.delete("FOUND A ROCK");
  for (const at of [3, 5, 6, 7, 8, 10]) {
    assert.ok(!special.has(rocks[at]!.slice(5)), rocks[at]);
  }
});

test("the mugs are counted, and the hint to praise comes after the line", () => {
  const m = pet();
  assert.equal(subAt(m, S.Chore, 2000), "JUST THE ONE");
  assert.equal(m.stage.caption, "MIRA WASHED 1 MUG");
  assert.equal(m.stage.pulse, false);
  assert.equal(subAt(m, S.Chore, 2000), "A STREAK");
  assert.equal(m.stage.caption, "MIRA WASHED MUG 2");
  play(m, S.Chore, 5000);
  assert.equal(m.stage.sub, "PRAISE NOW");
  assert.equal(m.stage.pulse, true);
  assert.equal(m.runs[S.Chore], 3);
});

test("a pet left alone counts nothing: nobody saw that mug", () => {
  const m = pet();
  const mugs = SCRIPTS[S.Chore].variants?.map((row) => row[1]) ?? [];
  const plain = SCRIPTS[S.ChoreIgnored].variants?.map((r) => r[1]) ?? [];
  m.untouched = T.AROUND_UNTOUCHED + 1;
  for (let i = 0; i < 4; i++) {
    assert.ok(mugs.includes(subAt(m, S.Chore, 2000)), m.stage.sub);
    assert.ok(plain.includes(subAt(m, S.ChoreIgnored, 2000)), m.stage.sub);
    enter(m, S.Gift, []);
  }
  assert.deepEqual(m.runs, {});

  // The owner is back: this is the first mug, and the first one ignored.
  m.untouched = T.AROUND_UNTOUCHED;
  assert.equal(subAt(m, S.Chore, 2000), "JUST THE ONE");
  assert.ok(plain.includes(subAt(m, S.ChoreIgnored, 2000)));
  assert.equal(subAt(m, S.ChoreIgnored, 2000), "THAT'S TWO");
});

test("a count stops at its limit and a new pet starts from nothing", () => {
  const m = pet();
  m.runs[S.Chore] = T.RUNS_MAX;
  enter(m, S.Chore, []);
  assert.equal(m.runs[S.Chore], T.RUNS_MAX);
  enter(m, S.JokeNo, []);
  assert.equal(m.slight, S.JokeNo);
  enter(m, S.Adopt, []);
  assert.deepEqual(m.runs, {});
  assert.equal(m.slight, S.Idle);
});

test("praise withheld is counted in a row, and praise starts it over", () => {
  const m = pet();
  const plain = SCRIPTS[S.ChoreIgnored].variants?.map((r) => r[1]) ?? [];
  assert.ok(plain.includes(subAt(m, S.ChoreIgnored, 2000)));
  assert.equal(subAt(m, S.ChoreIgnored, 2000), "THAT'S TWO");
  assert.equal(subAt(m, S.ChoreIgnored, 2000), "THAT'S THREE");
  assert.equal(m.stage.caption, "MIRA KEEPS COUNT");
  assert.ok(plain.includes(subAt(m, S.ChoreIgnored, 2000)), "a fourth time");

  enter(m, S.ChorePraised, []);
  assert.equal(m.runs[S.ChoreIgnored], 0);
  assert.ok(plain.includes(subAt(m, S.ChoreIgnored, 2000)));
  assert.equal(subAt(m, S.ChoreIgnored, 2000), "THAT'S TWO");
});

test("a joke nobody laughed at comes up once, the next time it overthinks", () => {
  const m = pet();
  // With its ego kept up, so that only the slight can move the weight.
  const weight = (): number => {
    m.stats.ego = 90;
    return weightOf(m, S.Overthink);
  };
  const before = weight();
  enter(m, S.JokeAsk, []);
  choose(m, 1, []);
  assert.equal(m.state, S.JokeNo);
  assert.equal(m.slight, S.JokeNo);
  assert.ok(weight() > before, "it overthinks sooner");

  assert.equal(subAt(m, S.Overthink, 2000), "YOU SAID NO");
  assert.equal(m.slight, S.Idle);
  assert.notEqual(subAt(m, S.Overthink, 2000), "YOU SAID NO");

  // Nobody was there to ignore this mug: no touch for three gags.
  m.untouched = 3;
  enter(m, S.ChoreIgnored, []);
  assert.equal(m.slight, S.Idle);
  assert.notEqual(subAt(m, S.Overthink, 2000), "THE MUG...");
  m.untouched = 0;

  // The newest slight is the one it holds; an ignored mug has its own line.
  enter(m, S.JokeNo, []);
  enter(m, S.ChoreIgnored, []);
  assert.equal(subAt(m, S.Overthink, 2000), "THE MUG...");
});

test("a laugh settles the joke, and the second no in a row quits comedy", () => {
  const m = pet();
  const after = T.REACTION_MS + 100;
  assert.equal(play(m, S.JokeNo, after).stage.caption, "MIRA HAS WILTED");
  assert.equal(play(m, S.JokeNo, after).stage.caption, "MIRA QUIT COMEDY");
  assert.equal(play(m, S.JokeNo, after).stage.caption, "MIRA IS A POET");

  enter(m, S.JokeAsk, []);
  choose(m, 0, []);
  assert.equal(m.state, S.JokeYes);
  assert.equal(m.slight, S.Idle);
  assert.notEqual(subAt(m, S.Overthink, 2000), "YOU SAID NO");
  assert.equal(play(m, S.JokeNo, after).stage.caption, "MIRA HAS WILTED");
});

test("a joke nobody answered forgives nothing", () => {
  const m = pet();
  enter(m, S.JokeNo, []);
  // The next joke comes as a gag, and the question runs out on its own.
  m.untouched = 1;
  enter(m, S.JokeAsk, []);
  runUntil(m, T.CHOICE_TIMEOUT_MS + 1000, (p) => p.state === S.JokeYes);
  assert.equal(m.slight, S.JokeNo);
  assert.equal(m.runs[S.JokeNo], 1);
  assert.equal(subAt(m, S.Overthink, 2000), "YOU SAID NO");
});

test("a joke asked for and then left alone forgives nothing either", () => {
  const m = pet();
  enter(m, S.JokeNo, []);
  // The owner asks for the next joke from the menu, then walks away.
  m.untouched = 0;
  enter(m, S.JokeTell, []);
  runUntil(m, 40000, (p) => p.state === S.JokeYes);
  assert.equal(m.state, S.JokeYes);
  assert.equal(m.slight, S.JokeNo);
  assert.equal(m.runs[S.JokeNo], 1);

  // Asked again, and answered this time: that laugh settles it.
  enter(m, S.JokeAsk, []);
  m.untouched = 0;
  choose(m, 0, []);
  assert.equal(m.slight, S.Idle);
  assert.equal(m.runs[S.JokeNo], 0);
});

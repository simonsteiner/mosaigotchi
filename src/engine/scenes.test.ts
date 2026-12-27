// What the scenes do: with a touch, a shake or a breath, with the way the
// device is held, and with the row a run picks; and where the scenes that
// ask a question lead. Each test steps the pure engine at the real tick
// rate. The machine's own clock is in petFsm.test.ts.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MENU, SCRIPTS } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { adopt, enter, step } from "./petFsm.ts";
import { ENV, near, pet, rub, run, swipe, tap } from "./testKit.ts";
import * as T from "./tuning.ts";
import { PetState, type PetModel, type PetStateId } from "./types.ts";

const S = PetState;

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

test("the soup asks for breath 2.5 s after it is served", () => {
  const m = pet(S.SoupIntro);
  let lava = 0;
  let ms = 0;
  while (m.state === S.SoupIntro && ms < 10_000) {
    step(m, T.TICK_MS, [], ENV, []);
    ms += T.TICK_MS;
    if (m.state === S.SoupIntro && m.stage.sub) lava += T.TICK_MS;
  }
  assert.equal(m.state, S.SoupBlow);
  assert.ok(ms > 2300 && ms < 2700, `${Math.round(ms)} ms to the prompt`);
  // The line that says why it needs blowing still gets a second.
  assert.ok(lava >= 1000, `the lava line stood for ${Math.round(lava)} ms`);
  // What it says is said before the alarm of that line cuts in.
  const [, says, warns] = SCRIPTS[S.SoupIntro].beats;
  assert.ok(says?.say && warns?.sub);
  assert.ok(warns.at - says.at >= 700);
});

test("the display flips only while the microphone side is up", () => {
  for (const state of Object.values(S)) {
    const m = pet();
    enter(m, state, []);
    assert.equal(m.flip, state === S.SoupBlow, state);
  }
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

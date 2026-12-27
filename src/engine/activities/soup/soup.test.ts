// The soup game: the pet serves it as lava and the owner blows on it.
// Each test steps the real engine at the tick rate.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../../dialogue.ts";
import { enter, step } from "../../petFsm.ts";
import { ENV, near, pet, run } from "../../testKit.ts";
import * as T from "../../tuning.ts";
import { PetState } from "../../types.ts";
import { SOUP_LINES } from "./lines.ts";
import {
  SOUP,
  SOUP_COOL_MS,
  SOUP_HEAT,
  SOUP_TIMEOUT_MS,
  heatOf,
} from "./rules.ts";

const S = PetState;

test("blowing cools the soup; not blowing lets the pet eat it hot", () => {
  const m = pet(S.SoupBlow);
  m.stats.fullness = 20;
  assert.equal(heatOf(m), 1);
  assert.equal(m.stage.caption, "BLOW ON IT");
  run(m, SOUP_COOL_MS / 2, { mic: T.MIC_BLOW + 0.1 });
  near(heatOf(m), 0.5, 0.03);
  assert.equal(m.stage.caption, "STILL MAGMA");
  run(m, 500, { mic: T.MIC_BLOW - 0.05 });
  assert.ok(heatOf(m) > 0.5, "a pause lets it warm up again");
  run(m, SOUP_COOL_MS, {
    mic: T.MIC_BLOW,
    until: (x) => x.state !== S.SoupBlow,
  });
  assert.equal(m.state, S.SoupDone);
  near(m.stats.fullness, 50, 1);

  const cold = pet(S.SoupBlow);
  run(cold, SOUP_TIMEOUT_MS - 500, { mic: 0.05 });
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

test("the heat is the soup's slot of the scratch, and no other scene's", () => {
  const m = pet(S.SoupBlow);
  assert.deepEqual(m.scratch, [1, 0, 0, 0]);
  run(m, 1000, { mic: 1 });
  assert.ok(heatOf(m) < 1);
  assert.equal(m.scratch[SOUP_HEAT], heatOf(m));
  // Whatever comes next starts on a clean scratch.
  for (const state of [S.SoupDone, S.Idle, S.Feed]) {
    enter(m, state, []);
    assert.deepEqual(m.scratch, [0, 0, 0, 0], state);
  }
});

test("each line over the bowl is one line, and the row names them", () => {
  assert.equal(SOUP_LINES.length, 3);
  // One line of 12: the steam of the bowl rises right under it.
  for (const line of SOUP_LINES) assert.ok(line.length <= 12, line);
  assert.equal(SOUP.captions, SOUP_LINES);
});

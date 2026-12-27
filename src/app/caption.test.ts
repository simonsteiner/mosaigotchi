// The live region's text: what the screen says, plus what a player reads
// off the picture in the menu and on a choice.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MENU } from "../engine/activities/index.ts";
import { SCRIPTS } from "../engine/dialogue.ts";
import { DEFAULT_LOOK } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { adopt, enter, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import {
  PetState,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
} from "../engine/types.ts";
import { DEAD_LINE, captionOf } from "./caption.ts";

const STILL = { mic: 0, shaking: false, timeScale: 1 };

function petIn(state: PetStateId): PetModel {
  const m = createModel(7);
  enter(m, PetState.Adopt, []);
  adopt(m, "PIP", DEFAULT_LOOK, []);
  enter(m, state, []);
  step(m, TICK_MS, [], STILL, []);
  return m;
}

function input(m: PetModel, ev: HardwareInputEvent): void {
  step(m, TICK_MS, [ev], STILL, []);
}

test("a caption and its sub are read as two sentences", () => {
  const m = petIn(PetState.Idle);
  m.stage.caption = "PIP MADE SOUP";
  m.stage.sub = "IT IS LAVA";
  assert.equal(captionOf(m), "PIP MADE SOUP. IT IS LAVA");
  m.stage.sub = "";
  assert.equal(captionOf(m), "PIP MADE SOUP");
});

test("a dead screen is read as what wakes it, not as its last caption", () => {
  const m = petIn(PetState.Idle);
  m.plugged = false;
  m.battery = 0;
  m.stage.caption = "PIP MADE SOUP";
  step(m, TICK_MS, [], STILL, []);
  assert.equal(m.state, PetState.Dead);
  assert.equal(captionOf(m), DEAD_LINE);
  assert.match(DEAD_LINE, /cable/);
});

test("a card is read in place of the caption, both its lines", () => {
  const m = petIn(PetState.Idle);
  m.stage.caption = "UNDER THE CARD";
  m.stage.big = "SOUP|IS WET";
  assert.equal(captionOf(m), "SOUP. IS WET");
});

test("the menu names the item under the cursor and where it is", () => {
  const m = petIn(PetState.Menu);
  const n = MENU.length;
  assert.equal(captionOf(m), `Menu: ${MENU[0]!.label}, 1 of ${n}`);
  const seen = new Set<string>();
  for (let i = 0; i < n; i++) {
    seen.add(captionOf(m));
    input(m, { type: "swipe", step: 1 });
  }
  // Every item says something of its own, and the round ends where it began.
  assert.equal(seen.size, n);
  assert.equal(captionOf(m), `Menu: ${MENU[0]!.label}, 1 of ${n}`);
  input(m, { type: "swipe", step: -1 });
  assert.equal(captionOf(m), `Menu: ${MENU[n - 1]!.label}, ${n} of ${n}`);
});

test("a choice names both answers and the one that is picked", () => {
  const states = (Object.keys(SCRIPTS) as PetStateId[]).filter(
    (id) => SCRIPTS[id].choice,
  );
  assert.ok(states.length >= 2);
  for (const state of states) {
    const m = petIn(state);
    const { yes, no } = SCRIPTS[state].choice!;
    for (const [stepBy, picked] of [
      [-1, yes],
      [1, no],
    ] as const) {
      input(m, { type: "swipe", step: stepBy });
      const text = captionOf(m);
      assert.ok(text.endsWith(`${yes} or ${no}: ${picked} is picked`), text);
    }
  }
});

test("a choice still reads its question", () => {
  const m = petIn(PetState.SpaceAsk);
  const { yes, no, safe } = SCRIPTS[PetState.SpaceAsk].choice!;
  const picked = safe === "yes" ? yes : no;
  assert.ok(m.stage.caption.length > 0);
  assert.equal(
    captionOf(m),
    `${m.stage.caption} ${yes} or ${no}: ${picked} is picked`,
  );
});

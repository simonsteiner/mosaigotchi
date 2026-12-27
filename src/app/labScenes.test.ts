// The lab's scene buttons: the core's own and the activities', each once
// and in the group of who starts it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { ACTIVITIES } from "../engine/activities/index.ts";
import type { Activity } from "../engine/activities/activity.ts";
import { SCRIPTS } from "../engine/dialogue.ts";
import { PetState } from "../engine/types.ts";
import { labGroups } from "./labScenes.ts";

const S = PetState;

test("every scene of the lab is a state, and none is there twice", () => {
  const scenes = labGroups().flatMap((g) => g.scenes);
  for (const s of scenes) assert.ok(SCRIPTS[s.state], s.label);
  const states = scenes.map((s) => s.state);
  assert.equal(new Set(states).size, states.length);
  for (const a of ACTIVITIES) {
    const mine = scenes.filter((s) => s.state === a.entry);
    assert.equal(mine.length, a.lab ? 1 : 0, a.entry);
    if (a.lab) assert.equal(mine[0]?.label, a.lab);
  }
});

test("an activity no list names goes last, with who starts it", () => {
  const gag: Activity = {
    entry: S.Dance,
    scripts: {},
    lab: "A",
    gag: () => 1,
  };
  const own: Activity = { entry: S.Flirt, scripts: {}, lab: "B" };
  const quiet: Activity = { entry: S.Adore, scripts: {} };
  const [pet, you, device] = labGroups([gag, own, quiet]);
  assert.equal(pet?.scenes.at(-1)?.label, "A");
  assert.equal(you?.scenes.at(-1)?.label, "B");
  const all = [pet, you, device].flatMap((g) => g?.scenes ?? []);
  assert.equal(all.filter((s) => s.label === "A").length, 1);
  assert.equal(all.filter((s) => s.label === "B").length, 1);
  assert.ok(!all.some((s) => s.state === S.Adore));
});

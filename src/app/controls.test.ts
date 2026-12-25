// What the page shows as resting: the touches the pet does not take, and
// the scenes the lab cannot start.

import assert from "node:assert/strict";
import { test } from "node:test";

import { EXAMPLES } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { adopt, enter, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import { PetState, type PetModel } from "../engine/types.ts";
import { acceptsKey, canTrigger, sceneBlock } from "./controls.ts";

const S = PetState;

function pet(): PetModel {
  const m = createModel(3);
  adopt(m, "MIRA", EXAMPLES[0]!.look, []);
  enter(m, S.Idle, []);
  m.nextGagMs = Infinity;
  return m;
}

function tick(m: PetModel, times = 1): void {
  const env = { mic: 0, shaking: false, timeScale: 1 };
  for (let i = 0; i < times; i++) step(m, TICK_MS, [], env, []);
}

test("the idle pet takes every touch but a blow", () => {
  assert.equal(acceptsKey(pet()), "tap swipe rub shake");
});

test("a scripted scene, the adoption screen and a dead screen take none", () => {
  const scene = pet();
  enter(scene, S.Hello, []);
  assert.equal(acceptsKey(scene), "shake");

  const nobody = createModel(3);
  enter(nobody, S.Adopt, []);
  assert.equal(acceptsKey(nobody), "");

  const dead = pet();
  dead.battery = 0;
  tick(dead);
  assert.equal(dead.state, S.Dead);
  assert.equal(acceptsKey(dead), "");
});

test("only the soup takes a blow", () => {
  const m = pet();
  enter(m, S.SoupBlow, []);
  assert.ok(acceptsKey(m).split(" ").includes("blow"));
});

test("the lab starts any scene for a pet at home, never the adoption", () => {
  const m = pet();
  assert.equal(sceneBlock(m), "");
  assert.equal(canTrigger(m, S.Feed), true);
  assert.equal(canTrigger(m, S.Boot), true);
  assert.equal(canTrigger(m, S.Adopt), false);
});

test("with nobody home the lab only boots", () => {
  const fresh = createModel(3);
  enter(fresh, S.Adopt, []);
  const gone = pet();
  enter(gone, S.Gone, []);
  for (const m of [fresh, gone]) {
    assert.equal(sceneBlock(m), "nobody");
    assert.equal(canTrigger(m, S.Feed), false);
    assert.equal(canTrigger(m, S.Boot), true);
  }
});

test("a flat battery blocks every scene until there is power", () => {
  const m = pet();
  m.battery = 0;
  tick(m);
  assert.equal(sceneBlock(m), "power");
  assert.equal(canTrigger(m, S.Feed), false);
  assert.equal(canTrigger(m, S.Boot), false);

  // A scene started anyway would be a dead screen one tick later.
  enter(m, S.Feed, []);
  tick(m);
  assert.equal(m.state, S.Dead);

  m.plugged = true;
  assert.equal(sceneBlock(m), "");
  m.plugged = false;
  m.battery = 30;
  assert.equal(sceneBlock(m), "");
});

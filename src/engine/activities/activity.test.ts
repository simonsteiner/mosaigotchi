// What a touch does is part of a script: `on` names where a deed leads,
// and doing() says whether the owner does it in this tick. Each test steps
// the real engine.

import assert from "node:assert/strict";
import { test } from "node:test";

import { acceptsOf } from "../accepts.ts";
import { SCRIPTS } from "../dialogue.ts";
import { step } from "../petFsm.ts";
import { ENV, pet, rub, swipe, tap } from "../testKit.ts";
import { MIC_BLOW, SHAKE_START_MS, TICK_MS } from "../tuning.ts";
import {
  PetState,
  type HardwareInputEvent,
  type PetStateId,
  type Script,
  type TouchDeed,
} from "../types.ts";
import { doing } from "./activity.ts";

const S = PetState;
const ENTRIES = Object.entries(SCRIPTS) as [PetStateId, Script][];
const HAND: Record<TouchDeed, HardwareInputEvent> = {
  tap: tap(40, 40),
  swipe: swipe(1),
  rub,
};

test("doing reads a touch from the tick's events", () => {
  const m = pet();
  for (const deed of ["tap", "swipe", "rub"] as const) {
    assert.equal(doing(m, deed, [], ENV), false);
    assert.equal(doing(m, deed, [HAND[deed]], ENV), true);
    const others = Object.values(HAND).filter((ev) => ev !== HAND[deed]);
    assert.equal(doing(m, deed, others, ENV), false);
  }
  assert.equal(doing(m, "tap", [{ type: "usb", plugged: true }], ENV), false);
});

test("doing reads a breath from the microphone and a shake that lasted", () => {
  const m = pet();
  assert.equal(doing(m, "blow", [], { ...ENV, mic: MIC_BLOW - 0.01 }), false);
  assert.equal(doing(m, "blow", [], { ...ENV, mic: MIC_BLOW }), true);
  // One reading of the sensor is no shake yet.
  assert.equal(doing(m, "shake", [], { ...ENV, shaking: true }), false);
  assert.equal(
    doing({ ...m, shakeMs: SHAKE_START_MS }, "shake", [], ENV),
    true,
  );
  const shaking = { ...ENV, shaking: true };
  let ms = 0;
  while (m.state !== S.Shake && ms < 5000) {
    assert.equal(doing(m, "shake", [], shaking), false, `after ${ms} ms`);
    step(m, TICK_MS, [], shaking, []);
    ms += TICK_MS;
  }
  assert.ok(Math.abs(ms - SHAKE_START_MS) <= TICK_MS, `${ms} ms`);
});

test("a touch a script names leads where the script says", () => {
  let rules = 0;
  for (const [state, script] of ENTRIES) {
    for (const [deed, go] of Object.entries(script.on ?? {})) {
      rules++;
      const m = pet(state);
      step(m, TICK_MS, [], ENV, []);
      step(m, TICK_MS, [HAND[deed as TouchDeed]], ENV, []);
      assert.equal(m.state, go, `${state}: ${deed}`);
      assert.ok(m.stateMs <= TICK_MS, `${state}: ${deed} starts the scene`);
      // And the page is told so.
      assert.equal(acceptsOf(pet(state))[deed as TouchDeed], true, state);
    }
  }
  assert.ok(rules >= 6);
});

test("a touch a script does not name leaves the scene alone", () => {
  for (const [state, script] of ENTRIES) {
    if (!script.on) continue;
    for (const deed of ["tap", "swipe", "rub"] as const) {
      if (script.on[deed]) continue;
      const m = pet(state);
      step(m, TICK_MS, [HAND[deed]], ENV, []);
      assert.equal(m.state, state, `${state}: ${deed}`);
      assert.equal(acceptsOf(pet(state))[deed], false, `${state}: ${deed}`);
    }
  }
});

test("the scenes that wait for one touch say so in their script", () => {
  assert.deepEqual(SCRIPTS[S.Hiccup].on, { tap: S.HiccupCured });
  assert.deepEqual(SCRIPTS[S.Chore].on, { tap: S.ChorePraised });
  assert.deepEqual(SCRIPTS[S.PatAsk].on, { rub: S.Pat });
  // A pet that was just touched takes a pat, and nothing else.
  assert.deepEqual(SCRIPTS[S.Boop].on, { rub: S.Pat });
  assert.deepEqual(SCRIPTS[S.PatEnd].on, { rub: S.Pat });
  // Another tap, another outfit.
  assert.deepEqual(SCRIPTS[S.Style].on, { tap: S.Style });
});

test("a script answers with `on` or with a choice, never both", () => {
  for (const [state, script] of ENTRIES) {
    assert.ok(!(script.on && script.choice), state);
    for (const go of Object.values(script.on ?? {})) {
      assert.ok(SCRIPTS[go], `${state}: on leads to ${go}`);
    }
  }
});

// Trying looks on the pet that lives here: what the device shows, what a
// save holds meanwhile, and what keeping and dropping leave behind. The
// engine is the real one, stepped at TICK_MS.

import assert from "node:assert/strict";
import { test } from "node:test";

import { EXAMPLES, type Look } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { restore, serialize } from "../engine/persist.ts";
import { adopt, enter, preview, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import { PetState, type Effect, type PetModel } from "../engine/types.ts";
import {
  createTrial,
  dropLook,
  isHome,
  keepLook,
  lookKey,
  toSave,
  tryLook,
  type LookTrial,
} from "./lookTrial.ts";

const FIRST = EXAMPLES[0]!.look;
const OTHER = EXAMPLES[2]!.look;
const STILL = { mic: 0, shaking: false, timeScale: 1 };

/** A device on its adoption screen. */
function unboxed(): PetModel {
  const m = createModel(7);
  enter(m, PetState.Adopt, []);
  return m;
}

/** FIRST lives here under the name PIP, idle. */
function home(): PetModel {
  const m = unboxed();
  assert.ok(adopt(m, "PIP", FIRST, []));
  enter(m, PetState.Idle, []);
  return m;
}

/** What a reload would find after a save right now. */
function reloaded(m: PetModel, trial: LookTrial): PetModel {
  return restore(serialize(toSave(m, trial), 0), 0, 1);
}

/** Picks STYLE in the device's menu, as the owner's hands would. */
function style(m: PetModel): void {
  enter(m, PetState.Style, []);
  step(m, TICK_MS, [], STILL, []);
}

test("a look has one key, and every field counts in it", () => {
  assert.equal(lookKey(FIRST), lookKey({ ...FIRST }));
  const turned = Object.fromEntries(Object.entries(FIRST).reverse()) as Look;
  assert.equal(lookKey(turned), lookKey(FIRST));
  for (const key of Object.keys(FIRST) as (keyof Look)[]) {
    const other = { ...FIRST, [key]: `${FIRST[key]}!` } as Look;
    assert.notEqual(lookKey(other), lookKey(FIRST), key);
  }
});

test("no two starter pets look the same", () => {
  const keys = new Set(EXAMPLES.map((ex) => lookKey(ex.look)));
  assert.equal(keys.size, EXAMPLES.length);
});

test("a tried look shows on the pet and leaves the rest of it alone", () => {
  const m = home();
  const trial = createTrial();
  const stats = { ...m.stats };
  assert.ok(tryLook(m, trial, OTHER, []));
  assert.equal(lookKey(m.look), lookKey(OTHER));
  assert.equal(m.name, "PIP");
  assert.equal(m.state, PetState.Idle);
  assert.deepEqual(m.stats, stats);
});

test("a save while trying holds the look the pet really has", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  tryLook(m, trial, EXAMPLES[4]!.look, []);
  const back = reloaded(m, trial);
  assert.equal(lookKey(back.look), lookKey(FIRST));
  assert.equal(back.name, "PIP");
});

test("keeping makes the tried look the pet's own, and a name with it", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  assert.ok(keepLook(m, trial, ""));
  assert.equal(trial.kept, null);
  assert.equal(m.name, "PIP");
  assert.equal(lookKey(reloaded(m, trial).look), lookKey(OTHER));

  tryLook(m, trial, FIRST, []);
  assert.ok(keepLook(m, trial, " noodle "));
  assert.equal(m.name, "NOODLE");
  assert.equal(lookKey(reloaded(m, trial).look), lookKey(FIRST));
});

test("a name the screen cannot show keeps nothing", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  assert.equal(keepLook(m, trial, "~~~"), false);
  assert.equal(m.name, "PIP");
  assert.notEqual(trial.kept, null);
  assert.equal(lookKey(reloaded(m, trial).look), lookKey(FIRST));
});

test("dropping puts the pet's own look back", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  dropLook(m, trial);
  assert.equal(lookKey(m.look), lookKey(FIRST));
  assert.equal(trial.kept, null);
  // Nothing tried: dropping again changes nothing.
  dropLook(m, trial);
  assert.equal(lookKey(m.look), lookKey(FIRST));
});

test("STYLE on the device during a try changes the try, not the pet", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  style(m);
  assert.notEqual(m.look.top, OTHER.top);
  const shown = lookKey(m.look);
  // The engine saves after STYLE: that save still holds the real look.
  assert.equal(lookKey(reloaded(m, trial).look), lookKey(FIRST));
  // The starter's own look is untouched by the change on the pet.
  assert.equal(lookKey(OTHER), lookKey(EXAMPLES[2]!.look));

  // Keeping saves what the device shows, the new top included.
  assert.ok(keepLook(m, trial, ""));
  assert.equal(lookKey(reloaded(m, trial).look), shown);
});

test("dropping after STYLE on the device takes that off too", () => {
  const m = home();
  const trial = createTrial();
  tryLook(m, trial, OTHER, []);
  style(m);
  dropLook(m, trial);
  assert.equal(lookKey(m.look), lookKey(FIRST));
});

test("nobody home, nothing to try on or keep", () => {
  const m = unboxed();
  const trial = createTrial();
  assert.equal(isHome(m), false);
  assert.equal(tryLook(m, trial, OTHER, []), false);
  assert.equal(keepLook(m, trial, "PIP"), false);
  assert.equal(trial.kept, null);

  const gone = home();
  gone.left = true;
  assert.equal(isHome(gone), false);
  assert.equal(tryLook(gone, trial, OTHER, []), false);
});

test("a look the engine does not know is not tried on", () => {
  const m = home();
  const trial = createTrial();
  assert.equal(tryLook(m, trial, null as unknown as Look, []), false);
  assert.equal(trial.kept, null);
  assert.equal(lookKey(m.look), lookKey(FIRST));
});

test("the adoption screen never saves the name being typed", () => {
  const m = unboxed();
  const trial = createTrial();
  preview(m, "NOODLE", OTHER);
  assert.equal(m.name, "NOODLE");
  const back = reloaded(m, trial);
  assert.equal(back.name, "");
  assert.equal(isHome(back), false);
  // The model on the device keeps the name it is showing.
  assert.equal(m.name, "NOODLE");
});

test("a try closes the device's menu when it starts and when it changes the pet", () => {
  const m = home();
  const trial = createTrial();
  const out: Effect[] = [];
  // "Look and voice" tries the pet's own look on. The menu closes although
  // nothing changes yet: the form must not open over a pet nobody sees.
  enter(m, PetState.Menu, []);
  assert.ok(tryLook(m, trial, { ...m.look }, out));
  assert.equal(m.state, PetState.Idle);

  // Later too: the menu opened while the creator is open hides the pet
  // just the same when another look is picked.
  enter(m, PetState.Menu, []);
  assert.ok(tryLook(m, trial, OTHER, out));
  assert.equal(m.state, PetState.Idle);

  // A later try with the look the pet already wears leaves the menu to
  // the owner: STYLE there changes the try.
  enter(m, PetState.Menu, []);
  assert.ok(tryLook(m, trial, OTHER, out));
  assert.equal(m.state, PetState.Menu);
});

test("a try leaves every other scene to play on", () => {
  const m = home();
  const trial = createTrial();
  enter(m, PetState.Feed, []);
  assert.ok(tryLook(m, trial, OTHER, []));
  assert.equal(m.state, PetState.Feed);
});

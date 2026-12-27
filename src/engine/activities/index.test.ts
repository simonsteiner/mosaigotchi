// The table of activities and what reads it. A new activity is covered by
// these the day it gets its row: its scripts are the engine's, its demo
// plays it to the end, and its files load in any order.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { test } from "node:test";

import { CORE_MENU, SCRIPTS } from "../dialogue.ts";
import { fill } from "../model.ts";
import { step } from "../petFsm.ts";
import { pet } from "../testKit.ts";
import { CORE_GAGS, TICK_MS } from "../tuning.ts";
import { PetState, type PetStateId } from "../types.ts";
import type { Activity } from "./activity.ts";
import {
  ACTIVITIES,
  GAGS,
  MENU,
  activityOf,
  demoOf,
  isCalm,
  placed,
} from "./index.ts";

const S = PetState;
const HERE = import.meta.dirname;

/** Every .ts file under this folder that is not a test. */
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) return sources(path);
    return /(?<!\.test)\.ts$/.test(e.name) ? [path] : [];
  });
}

test("an activity's scripts are the engine's, and its entry is one", () => {
  const owner: Partial<Record<PetStateId, PetStateId>> = {};
  for (const a of ACTIVITIES) {
    const states = Object.keys(a.scripts) as PetStateId[];
    assert.ok(states.includes(a.entry), `${a.entry} has no script`);
    for (const state of states) {
      // Listed in scripts.ts: the very script, not a copy of it.
      assert.equal(SCRIPTS[state], a.scripts[state], `${a.entry}: ${state}`);
      assert.equal(owner[state], undefined, `${state} is in two activities`);
      owner[state] = a.entry;
      assert.equal(activityOf(state), a);
    }
    // What the row says of a state is of a state of its own: one of
    // another's would never be looked up.
    for (const state of [
      ...(a.calm ?? []),
      ...Object.keys(a.draw ?? {}),
      ...Object.keys(a.demo ?? {}),
    ]) {
      assert.ok(states.includes(state as PetStateId), `${a.entry}: ${state}`);
    }
  }
  assert.equal(activityOf(S.Idle), undefined);
});

test("every activity ends: played as its demo plays it, the pet is idle", () => {
  for (const a of ACTIVITIES) {
    const m = pet(a.entry);
    const seen = new Set<PetStateId>();
    let ms = 0;
    while (m.state !== S.Idle && ms < 60_000) {
      seen.add(m.state);
      // A caption no script of its sets is one its tick wrote: the row
      // names those, so the fit test finds them.
      const said = m.stage.caption;
      const scripted = (a.scripts[m.state]?.beats ?? []).some(
        (b) => b.caption !== undefined && fill(b.caption, m) === said,
      );
      if (said && !scripted) {
        const named = (a.captions ?? []).includes(said);
        assert.ok(named, `${a.entry} writes "${said}", not in its row`);
      }
      const play = demoOf(m.state)?.play?.(m.stateMs) ?? {};
      const env = {
        mic: play.mic ?? 0,
        shaking: play.shaking ?? false,
        timeScale: 1,
      };
      step(m, TICK_MS, [...(play.inputs ?? [])], env, []);
      ms += TICK_MS;
    }
    assert.equal(m.state, S.Idle, `${a.entry} is still on after a minute`);
    for (const state of seen) assert.equal(activityOf(state), a, state);
    assert.ok(seen.size > 1, `${a.entry} showed one state only`);
  }
});

test("an activity's item stands where the core's list names its entry", () => {
  const row = (entry: PetStateId, label?: string): Activity => ({
    entry,
    scripts: {},
    ...(label ? { lab: label } : {}),
  });
  const all = [
    row(S.Dance, "dance"),
    row(S.Trick),
    row(S.Flirt, "flirt"),
    row(S.Adore, "adore"),
  ];
  const item = (a: Activity) => (a.lab ? { label: a.lab } : undefined);
  const core = [{ label: "one" }, S.Flirt, { label: "two" }, S.Trick];
  const labels = (list: { label: string }[]) => list.map((x) => x.label);
  // Named: in its place. Named with nothing to show: left out. Not
  // named: last, in the table's order.
  assert.deepEqual(labels(placed(core, item, undefined, all)), [
    "one",
    "flirt",
    "two",
    "dance",
    "adore",
  ]);
  const noDance = (a: Activity) => a.entry !== S.Dance;
  assert.deepEqual(labels(placed(core, item, noDance, all)), [
    "one",
    "flirt",
    "two",
    "adore",
  ]);
});

test("the menu and the gag pool hold every activity's item once", () => {
  for (const a of ACTIVITIES) {
    const items = MENU.filter((i) => i.go === a.entry);
    assert.equal(items.length, a.menu ? 1 : 0, `menu: ${a.entry}`);
    if (a.menu) assert.equal(items[0]?.label, a.menu.label);
    const gags = GAGS.filter((g) => g.state === a.entry);
    assert.equal(gags.length, a.gag ? 1 : 0, `gag: ${a.entry}`);
    if (a.gag) assert.equal(gags[0]?.weight, a.gag);
  }
  // A place a core list keeps is the place of an activity that exists.
  for (const it of [...CORE_MENU, ...CORE_GAGS]) {
    if (typeof it !== "string") continue;
    assert.ok(
      ACTIVITIES.some((a) => a.entry === it),
      `${it} is no entry`,
    );
  }
  // Nothing else is in them: the core's own items and one per activity
  // that has one, whether a core list names its place or it goes last.
  const own = (core: readonly unknown[]): number =>
    core.filter((it) => typeof it !== "string").length;
  const menus = ACTIVITIES.filter((a) => a.menu).length;
  const gags = ACTIVITIES.filter((a) => a.gag).length;
  assert.equal(MENU.length, own(CORE_MENU) + menus);
  assert.equal(GAGS.length, own(CORE_GAGS) + gags);
});

test("a calm state is one of an activity's own", () => {
  assert.equal(isCalm(S.Idle), false);
  for (const a of ACTIVITIES) {
    for (const state of Object.keys(a.scripts) as PetStateId[]) {
      assert.equal(isCalm(state), a.calm?.includes(state) === true, state);
    }
  }
});

test("every file of the folder loads as the first one", () => {
  // The table is built when index.ts loads. A file of a folder that
  // reached back to it would find it half built, but only when that file
  // happens to load first: each gets a process of its own to show it.
  for (const file of sources(HERE)) {
    const run = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--disable-warning=ExperimentalWarning",
        "--input-type=module",
        "-e",
        `await import(${JSON.stringify(file)}); await import(${JSON.stringify(`${HERE}/index.ts`)});`,
      ],
      { encoding: "utf8" },
    );
    assert.equal(run.status, 0, `${file}\n${run.stderr.slice(0, 600)}`);
  }
});

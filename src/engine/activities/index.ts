// The table of activities, and what reads it: the state machine (enter,
// tick, calm), the renderer (draw), the menu, the gag pool, the lab and
// the sheets. An activity is a folder here and one row below; its lines
// are also named in scripts.ts. What is not a folder yet is still in the
// core's own lists, which say where an activity's item stands among
// theirs (placed). docs/activities.md has the plan.
//
// No file of an activity's folder may import this one, or petFsm.ts,
// modes.ts or accepts.ts, which do: the table is built when this file
// loads, from folders that have loaded. index.test.ts loads each on its
// own to hold that.

import { CORE_MENU, type MenuItem } from "../dialogue.ts";
import { CORE_GAGS, type Gag } from "../tuning.ts";
import type { PetStateId } from "../types.ts";
import type { Activity, Demo, Draw } from "./activity.ts";
import { SOUP } from "./soup/rules.ts";

/** Every activity with a folder. */
export const ACTIVITIES: readonly Activity[] = [SOUP];

const BY_STATE: Partial<Record<PetStateId, Activity>> = {};
for (const a of ACTIVITIES) {
  for (const state of Object.keys(a.scripts) as PetStateId[]) {
    BY_STATE[state] = a;
  }
}

/** The activity a state belongs to; none for a state of the core. */
export function activityOf(state: PetStateId): Activity | undefined {
  return BY_STATE[state];
}

/** True in an activity's state that a shake does not interrupt. */
export function isCalm(state: PetStateId): boolean {
  return BY_STATE[state]?.calm?.includes(state) === true;
}

/** The state's own picture, if it has one. */
export function drawOf(state: PetStateId): Draw | undefined {
  return BY_STATE[state]?.draw?.[state];
}

/** How to show the state off, if its activity says. */
export function demoOf(state: PetStateId): Demo | undefined {
  return BY_STATE[state]?.demo?.[state];
}

/**
 * A list of the core's with the activities' items in it. Where the list
 * names an entry state, that activity's item stands; an activity the list
 * does not name goes last, when `rest` takes it.
 */
export function placed<T extends object>(
  core: readonly (T | PetStateId)[],
  item: (a: Activity) => T | undefined,
  rest: (a: Activity) => boolean = () => true,
  all: readonly Activity[] = ACTIVITIES,
): T[] {
  const out: T[] = [];
  for (const it of core) {
    if (typeof it !== "string") out.push(it);
    else {
      const a = all.find((x) => x.entry === it);
      const made = a && item(a);
      if (made) out.push(made);
    }
  }
  for (const a of all) {
    if (core.includes(a.entry) || !rest(a)) continue;
    const made = item(a);
    if (made) out.push(made);
  }
  return out;
}

/** The on-device menu: swipe to browse, tap to start. */
export const MENU: readonly MenuItem[] = placed(CORE_MENU, (a) =>
  a.menu ? { ...a.menu, go: a.entry } : undefined,
);

/** What the pet may start on its own, and how likely each is. */
export const GAGS: readonly Gag[] = placed(CORE_GAGS, (a) =>
  a.gag ? { state: a.entry, weight: a.gag } : undefined,
);

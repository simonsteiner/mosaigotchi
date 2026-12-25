// What the page's controls would do right now, read off the model: which
// touches the pet takes (for the hands strip and the screen's cursor) and
// whether the lab can start a scene. Pure functions over the model, so the
// rules are tested without a page.

import { acceptsOf, type Accepts } from "../engine/accepts.ts";
import { PetState, type PetModel, type PetStateId } from "../engine/types.ts";
import { isHome } from "./lookTrial.ts";

const KINDS: readonly (keyof Accepts)[] = [
  "tap",
  "swipe",
  "rub",
  "shake",
  "blow",
];

/**
 * What the pet takes right now as one string of words, such as
 * "tap swipe rub shake": a plain value for the store, and CSS reads it
 * off an attribute with [data-accepts~="tap"].
 */
export function acceptsKey(m: PetModel): string {
  const accepts = acceptsOf(m);
  return KINDS.filter((kind) => accepts[kind]).join(" ");
}

/**
 * Why the lab cannot start a scene: "power" with a flat battery and no
 * cable (any scene would end in a dead screen at once), "nobody" with no
 * pet at home to play it. Empty when it can.
 */
export type SceneBlock = "" | "power" | "nobody";

export function sceneBlock(m: PetModel): SceneBlock {
  if (m.battery <= 0 && !m.plugged) return "power";
  return isHome(m) ? "" : "nobody";
}

/** True when `state` still runs under `block`: only BOOT with nobody home. */
export function sceneRuns(block: SceneBlock, state: PetStateId): boolean {
  return block === "" || (block === "nobody" && state === PetState.Boot);
}

/** True when the lab may start `state`. The adoption is never a scene. */
export function canTrigger(m: PetModel, state: PetStateId): boolean {
  return state !== PetState.Adopt && sceneRuns(sceneBlock(m), state);
}

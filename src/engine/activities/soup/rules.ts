// The soup game: the pet serves soup that is lava, and the owner blows on
// it until it is lukewarm. Its numbers, what it sets up and what a tick
// of blowing does; its writing is in lines.ts, its picture in draw.ts.

import { setCaption } from "../../model.ts";
import {
  PetState,
  type PetModel,
  type PetStateId,
  type SensorFrame,
} from "../../types.ts";
import { doing, type Activity } from "../activity.ts";
import { drawSoup } from "./draw.ts";
import { SOUP_LINES, SOUP_MENU, SOUP_SCRIPTS } from "./lines.ts";

const S = PetState;

/** Blowing time that cools the soup from lava to lukewarm. */
export const SOUP_COOL_MS = 3200;
/** Left alone, it warms up again in this time. */
export const SOUP_WARM_MS = 20000;
/** The pet eats it hot when it is not lukewarm by then. */
export const SOUP_TIMEOUT_MS = 16000;

/** The slot of the scratch that holds the heat, 1 (lava) to 0 (lukewarm). */
export const SOUP_HEAT = 0;

export function heatOf(m: PetModel): number {
  return m.scratch[SOUP_HEAT] ?? 0;
}

/** How hot that is in three steps: 0 nearly soup, 1 magma, 2 lava. */
export function soupStage(heat: number): 0 | 1 | 2 {
  return heat > 0.66 ? 2 : heat > 0.33 ? 1 : 0;
}

function enter(m: PetModel): void {
  if (m.state !== S.SoupBlow) return;
  m.scratch[SOUP_HEAT] = 1;
  // The owner blows at the microphone, at the device's other edge.
  m.flip = true;
}

function tick(
  m: PetModel,
  dtMs: number,
  env: SensorFrame,
): PetStateId | undefined {
  if (m.state !== S.SoupBlow) return undefined;
  m.timer += dtMs;
  const heat = doing(m, "blow", [], env)
    ? heatOf(m) - dtMs / SOUP_COOL_MS
    : Math.min(1, heatOf(m) + dtMs / SOUP_WARM_MS);
  m.scratch[SOUP_HEAT] = heat;
  setCaption(m, SOUP_LINES[soupStage(heat)]);
  if (heat <= 0) return S.SoupDone;
  if (m.timer >= SOUP_TIMEOUT_MS) return S.SoupFail;
  return undefined;
}

export const SOUP: Activity = {
  entry: S.SoupIntro,
  scripts: SOUP_SCRIPTS,
  gag: (m) => (m.stats.fullness < 60 ? 0.8 : 0.2),
  menu: SOUP_MENU,
  lab: "Soup",
  captions: SOUP_LINES,
  calm: [S.SoupBlow],
  enter,
  tick,
  draw: { [S.SoupBlow]: drawSoup },
  demo: {
    [S.SoupBlow]: {
      holdMs: 5200,
      long: true,
      // A breath to draw first, then blowing until it is done.
      play: (tMs) => ({ mic: tMs > 900 ? 1 : 0 }),
    },
  },
};

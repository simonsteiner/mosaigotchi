// The pet's data and the small helpers every other engine module shares:
// a fresh model, stat arithmetic, and filling the placeholders in a line.

import { SCRIPTS, MOODS } from "./dialogue.ts";
import { DEFAULT_LOOK } from "./looks.ts";
import {
  METERS_MS,
  MOOD_HIGH,
  MOOD_LOW,
  START_BATTERY,
  START_STATS,
} from "./tuning.ts";
import { DEFAULT_VOICE } from "./voices.ts";
import {
  PetState,
  type PetModel,
  type PetStateId,
  type PetStats,
  type Stage,
} from "./types.ts";

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function defaultStage(): Stage {
  return {
    caption: "",
    named: false,
    sub: "",
    pulse: false,
    big: "",
    bigAt: 0,
    face: "neutral",
    pose: "stand",
    prop: "none",
    fx: "none",
    extra: "none",
    tone: 1,
    who: 0,
    zoom: false,
  };
}

/**
 * Says that a meter moved with no scene to show it: the idle screen brings
 * its meters back for METERS_MS.
 */
export function news(m: PetModel): void {
  m.newsMs = 0;
}

/** A device fresh out of the box: booting, nobody home yet. */
export function createModel(seed: number = 1): PetModel {
  return {
    name: "",
    look: { ...DEFAULT_LOOK },
    voice: { ...DEFAULT_VOICE },
    stats: { ...START_STATS },
    battery: START_BATTERY,
    plugged: false,
    state: PetState.Boot,
    stateMs: 0,
    newsMs: METERS_MS,
    beat: 0,
    stage: defaultStage(),
    variant: 0,
    special: -1,
    runs: {},
    slight: PetState.Idle,
    idleMs: 0,
    nextGagMs: 0,
    recentGags: [],
    untouched: 0,
    dealt: {},
    seed: seed >>> 0,
    menu: 0,
    cursor: 0,
    scratch: [0, 0, 0, 0],
    timer: 0,
    shakeMs: 0,
    snacks: [-1, -1, -1],
    visitor: 1,
    flip: false,
    awayMs: 0,
    left: false,
    takes: [],
  };
}

export function addStats(m: PetModel, d: Partial<PetStats>): void {
  const s = m.stats;
  s.fullness = clamp(s.fullness + (d.fullness ?? 0), 0, 100);
  s.affection = clamp(s.affection + (d.affection ?? 0), 0, 100);
  s.ego = clamp(s.ego + (d.ego ?? 0), 0, 100);
}

/** The rows a state's deck deals; the owner's takes join the built-in. */
export function variantRows(
  m: PetModel,
  state: PetStateId,
): readonly (readonly string[])[] {
  const rows = SCRIPTS[state].variants ?? [];
  if (state !== PetState.HotTake) return rows;
  return [...rows, ...m.takes.map((t) => [t])];
}

/** The row this run fills its lines from: a special, or the one dealt. */
export function rowInPlay(m: PetModel): readonly string[] {
  if (m.special >= 0) return SCRIPTS[m.state].specials?.[m.special]?.row ?? [];
  return variantRows(m, m.state)[m.variant] ?? [];
}

/** "45 S", "12 MIN", "3 H", "2 D": how long the owner was away. */
export function formatAway(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 90) return `${s} S`;
  if (s < 5400) return `${Math.round(s / 60)} MIN`;
  if (s < 129600) return `${Math.round(s / 3600)} H`;
  return `${Math.round(s / 86400)} D`;
}

/** The mark a caption opens with when the pet's name is its first line. */
const NAME_FIRST = "{N} ";

/** Puts a line of dialogue on the stage as its caption. */
export function setCaption(m: PetModel, text: string): void {
  m.stage.caption = fill(text, m);
  m.stage.named = text.startsWith(NAME_FIRST);
}

/** Fills {N}, {B}, {T} and {V0} to {V9} in a line of dialogue. */
export function fill(text: string, m: PetModel): string {
  if (!text.includes("{")) return text;
  const row = rowInPlay(m);
  return text
    .replaceAll("{N}", m.name)
    .replaceAll("{B}", String(Math.max(0, Math.round(m.battery))))
    .replaceAll("{T}", formatAway(m.awayMs))
    .replace(/\{V(\d)\}/g, (_, i: string) => row[Number(i)] ?? "");
}

/** The idle caption, picked from whichever need is worst. */
export function moodLine(m: PetModel): string {
  const { fullness, affection, ego } = m.stats;
  if (fullness < MOOD_LOW) return MOODS.hungry;
  if (affection < MOOD_LOW) return MOODS.lonely;
  if (ego < MOOD_LOW) return MOODS.small;
  if (fullness > MOOD_HIGH && affection > MOOD_HIGH && ego > MOOD_HIGH) {
    return MOODS.thriving;
  }
  return MOODS.ok;
}

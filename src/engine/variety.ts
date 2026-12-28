// What keeps the pet from repeating itself. The variant rows of a script
// are dealt like cards, a round at a time, so no line plays twice in a row
// and none is left out for long. A gag stays out while it is one of the
// last few. And the wait before the next gag grows with every gag the
// owner lets pass without a touch. It also holds what the pet remembers, so
// that a repeat can be the joke: how often a state has run with the owner
// around (the second rock, the third ignored mug) and the last slight it
// has not brought up yet. All of it is plain numbers in the model.

import { GAGS } from "./activities/index.ts";
import { SCRIPTS } from "./dialogue.ts";
import { variantRows } from "./model.ts";
import { rand, randInt } from "./rng.ts";
import * as T from "./tuning.ts";
import { PetState, type PetModel, type PetStateId } from "./types.ts";

/** The most rows one deck deals: each is a bit of a 32 bit number. */
export const DECK_MAX = 31;

function bitCount(mask: number): number {
  let n = 0;
  for (let b = mask; b !== 0; b >>>= 1) n += b & 1;
  return n;
}

/** The bits of a script's built-in rows; the owner's rows come after. */
function builtIn(state: PetStateId): number {
  return 2 ** Math.min(SCRIPTS[state].variants?.length ?? 0, DECK_MAX) - 1;
}

/**
 * The variant row this run of `state` plays. A round deals every row once.
 * The row that ends a round sits the next one out, so no line plays twice
 * in a row; a row late in one round can still be early in the next. The
 * owner's own rows open a round, so a take just typed is the next one.
 */
export function dealVariant(m: PetModel, state: PetStateId): number {
  const n = Math.min(variantRows(m, state).length, DECK_MAX);
  if (n < 2) return 0;
  const all = 2 ** n - 1;
  let dealt = (m.dealt[state] ?? 0) & all;
  // A deck that shrank (the owner removed a take) can come up empty.
  if (dealt === all) dealt = 0;
  const open = all & ~dealt;
  const own = open & ~builtIn(state);
  const from = own !== 0 ? own : open;
  let skip = randInt(m, bitCount(from));
  let row = 0;
  while (!((from >>> row) & 1) || skip-- > 0) row++;
  dealt |= 1 << row;
  m.dealt[state] = dealt === all ? 1 << row : dealt;
  return row;
}

/** Gives the pet the owner's takes; all of them are dealt anew. */
export function replaceTakes(m: PetModel, takes: string[]): void {
  m.takes = takes;
  const state = PetState.HotTake;
  m.dealt[state] = (m.dealt[state] ?? 0) & builtIn(state);
}

/**
 * Sets the row this run of `state` plays, and keeps the pet's memory: the
 * state's run count, a slight taken or settled. A special for this run
 * comes first, then one for a slight not yet brought up, else a variant
 * is dealt. A script with `counts` only counts the runs of that kind.
 * Nothing is counted or taken as a slight that nobody was there for, and
 * only a touch forgives: a choice that timed out was nobody's answer.
 */
export function castRow(m: PetModel, state: PetStateId): void {
  const script = SCRIPTS[state];
  const around = m.untouched <= T.AROUND_UNTOUCHED;
  for (const id of m.untouched === 0 ? (script.forgives ?? []) : []) {
    m.runs[id] = 0;
    if (m.slight === id) m.slight = PetState.Idle;
  }
  const specials = script.specials ?? [];
  // A script that counts one kind of row deals first, to see what this
  // run is; any other looks for a special before it spends a card.
  const dealFirst = script.counts !== undefined || specials.length === 0;
  m.special = -1;
  m.variant = dealFirst ? dealVariant(m, state) : 0;
  const kind = variantRows(m, state)[m.variant]?.[0];
  const counted = script.counts === undefined || kind === script.counts;
  if (specials.length > 0 && counted) {
    if (around) {
      const run = Math.min((m.runs[state] ?? 0) + 1, T.RUNS_MAX);
      m.runs[state] = run;
      m.special = specials.findIndex((s) => s.run === run);
    }
    if (m.special < 0 && m.slight !== PetState.Idle) {
      m.special = specials.findIndex((s) => s.after === m.slight);
      if (m.special >= 0) m.slight = PetState.Idle;
    }
  }
  if (m.special < 0 && !dealFirst) m.variant = dealVariant(m, state);
  if (script.slight && around) m.slight = state;
}

/**
 * The gag the pet starts next: drawn by weight from the `gags` that are
 * not among the last GAG_MEMORY it played, and remembered as the newest.
 */
export function nextGag(
  m: PetModel,
  gags: readonly T.Gag[] = GAGS,
): PetStateId {
  const open = gags.filter((g) => g.weight(m) > 0);
  // With few gags open, forget the oldest ones rather than run dry.
  const keep = Math.min(T.GAG_MEMORY, open.length - 1);
  const recent = keep > 0 ? m.recentGags.slice(-keep) : [];
  const pool = open.filter((g) => !recent.includes(g.state));
  let total = 0;
  for (const g of pool) total += g.weight(m);
  let roll = rand(m) * total;
  let pick: PetStateId = pool[pool.length - 1]?.state ?? PetState.HotTake;
  for (const g of pool) {
    roll -= g.weight(m);
    if (roll < 0) {
      pick = g.state;
      break;
    }
  }
  m.recentGags = [...m.recentGags, pick].slice(-T.GAG_MEMORY);
  return pick;
}

/**
 * How long the pet idles before its next gag, in scaled ms. Each gag
 * nobody answered with a touch makes the wait longer, up to a limit.
 */
export function gagWait(m: PetModel): number {
  const base = T.GAG_MIN_MS + rand(m) * T.GAG_SPREAD_MS;
  return base * (1 + T.GAG_SLOW_STEP * Math.min(m.untouched, T.GAG_SLOW_MAX));
}

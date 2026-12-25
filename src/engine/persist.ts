// Saving and loading the pet. The save is one JSON string with a schema
// number; where it is kept (localStorage here, flash on the device) is the
// hardware layer's business. Anything that does not read as a valid save
// gives a fresh device rather than a half-restored pet.

import { hasGlyph } from "./font.ts";
import { cleanName } from "./looks.ts";
import { addStats, clamp, createModel } from "./model.ts";
import { AWAY_CAP_MS, DECAY_PER_S } from "./tuning.ts";
import type {
  ColorIndex,
  HairStyle,
  Look,
  PetModel,
  PetStats,
} from "./types.ts";

/** Bump when the saved shape changes, and teach restore() the old one. */
export const SCHEMA = 1;

const TAKES_MAX = 5;
const TAKE_CHARS = 40;

const HAIR_STYLES: readonly HairStyle[] = [
  "none",
  "curls",
  "bob",
  "bun",
  "buzz",
  "long",
  "tuft",
];

export function serialize(m: PetModel, nowMs: number): string {
  return JSON.stringify({
    schema: SCHEMA,
    name: m.name,
    look: m.look,
    stats: m.stats,
    battery: m.battery,
    plugged: m.plugged,
    left: m.left,
    takes: m.takes,
    seed: m.seed,
    savedAt: nowMs,
  });
}

/**
 * The owner's own lines, one per line of the text field, as the screen can
 * show them: upper case, drawable characters only, at most five.
 */
export function cleanTakes(raw: string): string[] {
  const out: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const chars = [...line.toUpperCase()].filter((ch) => hasGlyph(ch));
    const take = chars.join("").trim().slice(0, TAKE_CHARS).trim();
    if (take) out.push(take);
    if (out.length >= TAKES_MAX) break;
  }
  return out;
}

type Rec = Record<string, unknown>;

function isRec(v: unknown): v is Rec {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function colour(v: unknown): ColorIndex | null {
  const n = num(v);
  if (n === null || !Number.isInteger(n) || n < 0 || n > 15) return null;
  return n as ColorIndex;
}

function readLook(v: unknown): Look | null {
  if (!isRec(v)) return null;
  const skin = colour(v.skin);
  const hair = colour(v.hair);
  const top = colour(v.top);
  const legs = colour(v.legs);
  const hairStyle = HAIR_STYLES.find((h) => h === v.hairStyle);
  if (skin === null || hair === null || top === null || legs === null) {
    return null;
  }
  if (!hairStyle) return null;
  return {
    skin,
    hair,
    top,
    legs,
    hairStyle,
    glasses: v.glasses === true,
    beard: v.beard === true,
    ears: v.ears === true,
  };
}

function readStats(v: unknown): PetStats | null {
  if (!isRec(v)) return null;
  const fullness = num(v.fullness);
  const affection = num(v.affection);
  const ego = num(v.ego);
  if (fullness === null || affection === null || ego === null) return null;
  return {
    fullness: clamp(fullness, 0, 100),
    affection: clamp(affection, 0, 100),
    ego: clamp(ego, 0, 100),
  };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * A booting model from a saved string. `seed` starts the random generator
 * of a fresh device; a restored pet keeps its own.
 */
export function restore(
  text: string | null,
  nowMs: number,
  seed: number,
): PetModel {
  const m = createModel(seed);
  if (!text) return m;
  const raw = parse(text);
  if (!isRec(raw) || raw.schema !== SCHEMA) return m;
  const look = readLook(raw.look);
  const stats = readStats(raw.stats);
  const battery = num(raw.battery);
  const savedAt = num(raw.savedAt);
  if (!look || !stats || battery === null || savedAt === null) return m;
  if (typeof raw.name !== "string") return m;

  m.name = cleanName(raw.name);
  m.look = look;
  m.stats = stats;
  m.battery = clamp(battery, 0, 100);
  m.plugged = raw.plugged === true;
  m.left = raw.left === true;
  const savedSeed = num(raw.seed);
  if (savedSeed !== null) m.seed = savedSeed >>> 0;
  if (Array.isArray(raw.takes)) {
    const lines = raw.takes.filter((t): t is string => typeof t === "string");
    m.takes = cleanTakes(lines.join("\n"));
  }

  // The pet kept getting hungry while the page was closed, up to a cap, so
  // a week away leaves it sulking rather than at zero forever.
  m.awayMs = Math.max(0, nowMs - savedAt);
  if (m.name && !m.left) {
    const s = Math.min(m.awayMs, AWAY_CAP_MS) / 1000;
    addStats(m, {
      fullness: -DECAY_PER_S.fullness * s,
      affection: -DECAY_PER_S.affection * s,
      ego: -DECAY_PER_S.ego * s,
    });
  }
  return m;
}

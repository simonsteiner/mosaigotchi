// Saving and loading the pet. The save is one JSON string with a schema
// number; where it is kept (localStorage here, flash on the device) is the
// hardware layer's business. Anything that does not read as a valid save
// gives a fresh device rather than a half-restored pet.

import { GAGS } from "./activities/index.ts";
import { SCRIPTS } from "./dialogue.ts";
import { hasGlyph } from "./font.ts";
import { LOOK_FIELDS, PLAIN_LOOK, cleanLook, cleanName } from "./looks.ts";
import { addStats, clamp, createModel } from "./model.ts";
import { AWAY_CAP_MS, DECAY_PER_S, GAG_MEMORY, RUNS_MAX } from "./tuning.ts";
import {
  PetState,
  type Look,
  type PetModel,
  type PetStateId,
  type PetStats,
} from "./types.ts";
import { cleanVoice } from "./voices.ts";

/**
 * Bump when the saved shape changes, and teach restore() the old one.
 * 2: a look is one string id per field. A save of schema 1 held four
 * palette numbers, a hair style and three switches; it still loads, and
 * lookV1() gives its pet the nearest look the new parts can draw.
 * 3: a cat and a plant wear every part. In schema 2 they ignored some
 * fields; lookV2() sets those to what the pet looked like.
 * What the pet has played and remembers (recentGags, dealt, runs, slight)
 * joined later without a new number: a save that lacks them loads with
 * fresh decks and a pet that remembers nothing.
 */
export const SCHEMA = 3;
const OLD_SCHEMAS: readonly number[] = [1, 2];

const TAKES_MAX = 5;
const TAKE_CHARS = 40;

export function serialize(m: PetModel, nowMs: number): string {
  return JSON.stringify({
    schema: SCHEMA,
    name: m.name,
    look: m.look,
    voice: m.voice,
    stats: m.stats,
    battery: m.battery,
    plugged: m.plugged,
    left: m.left,
    takes: m.takes,
    recentGags: m.recentGags,
    dealt: m.dealt,
    runs: m.runs,
    slight: m.slight,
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

/**
 * The sixteen colours a schema 1 look named by index (off, white, grey,
 * slate, red, orange, yellow, green, mint, sky, indigo, violet, pink and
 * three skin tones), as today's ids. Spelled out instead of measured, so
 * a hue stays the hue its owner picked: mint fur turns green, not blue.
 */
const V1_CLOTH: readonly string[] = [
  "charcoal",
  "white",
  "white",
  "charcoal",
  "red",
  "orange",
  "yellow",
  "green",
  "mint",
  "blue",
  "blue",
  "purple",
  "pink",
  "yellow",
  "orange",
  "orange",
];
const V1_HAIRS: readonly string[] = [
  "black",
  "white",
  "grey",
  "black",
  "red",
  "ginger",
  "blond",
  "green",
  "green",
  "blue",
  "blue",
  "purple",
  "pink",
  "blond",
  "brown",
  "brown",
];
/** Only three of the old colours were skin tones; the rest fall back. */
const V1_SKIN: Readonly<Record<number, string>> = {
  13: "s1",
  14: "s3",
  15: "s5",
};

function v1Colour(
  table: readonly string[],
  index: unknown,
): string | undefined {
  const n = num(index);
  return n === null ? undefined : table[n];
}

/**
 * What an old on or off switch becomes: off is the field's first option
 * (none); on is `want` when the field offers it, else its first real one.
 */
function switched(key: keyof Look, on: unknown, want: string): string {
  const options = LOOK_FIELDS.find((f) => f.key === key)?.options ?? [];
  if (on !== true) return options[0]?.id ?? "none";
  const real = options.filter((o) => o.id !== "none");
  return (real.find((o) => o.id === want) ?? real[0])?.id ?? "none";
}

/** Old hair styles that live on under another id. */
const V1_HAIR: Readonly<Record<string, string>> = { tuft: "crop" };

/**
 * The look of a schema 1 save in today's ids. Never fails. What the old
 * look could not say, and any value that maps to nothing, takes the
 * field's fallback: off where it can be off (no hat, no gear), the plain
 * look's otherwise.
 */
function lookV1(raw: unknown): Look {
  const old = isRec(raw) ? raw : {};
  const guess: Rec = {};
  // Every old pet was a person; cat ears were a switch on that head, and
  // the head's colour is the cat's coat today.
  const cat = old.ears === true;
  guess.species = cat ? "cat" : "human";
  const style = typeof old.hairStyle === "string" ? old.hairStyle : "";
  guess.hairStyle = V1_HAIR[style] ?? style;
  guess.glasses = switched("glasses", old.glasses, "round");
  guess.facialHair = switched("facialHair", old.beard, "beard");
  const skin = num(old.skin);
  guess.skin = skin === null ? undefined : V1_SKIN[skin];
  const coat = cat ? v1Colour(V1_HAIRS, old.skin) : undefined;
  guess.hair = coat ?? v1Colour(V1_HAIRS, old.hair);
  guess.top = v1Colour(V1_CLOTH, old.top);
  guess.legs = v1Colour(V1_CLOTH, old.legs);
  return cleanLook(guess) ?? { ...PLAIN_LOOK };
}

/**
 * A schema 2 cat had its muzzle, belly and paws in the light shade of its
 * fur. The skin tone nearest to that: the browns are the very same colour.
 */
const MUZZLE_V2: Partial<Record<Look["hair"], Look["skin"]>> = {
  ginger: "s3",
  red: "s3",
  brown: "s4",
  darkbrown: "s5",
};

/** The hats whose rim cut off a plant's sprout in schema 2. */
const CUT_SPROUT_V2: readonly string[] = ["beanie", "cap", "wrap"];

/**
 * The look of a schema 2 save. A cat was fur and a neckerchief whatever
 * its clothes said, a plant a terracotta pot with a sprout: what the save
 * holds in those fields never showed, so it must not turn up now. The
 * socks are new, in the colour of the top their owner did pick.
 */
function lookV2(raw: unknown): Look | null {
  const look = cleanLook(raw);
  if (!look || look.species === "human") return look;
  look.outfit = "kerchief";
  look.legStyle = "socks";
  look.legs = look.top;
  if (look.species === "cat") {
    look.skin = MUZZLE_V2[look.hair] ?? "s1";
    return look;
  }
  look.skin = "s3";
  look.build = "slim";
  look.mobility = "none";
  // "None" still drew a sprout, but for a hat that cut it off.
  if (look.hairStyle === "none" && !CUT_SPROUT_V2.includes(look.headwear)) {
    look.hairStyle = "sprout";
  }
  return look;
}

function lookOf(schema: number, raw: unknown): Look | null {
  if (schema === 1) return lookV1(raw);
  return schema === 2 ? lookV2(raw) : cleanLook(raw);
}

const STATES: readonly string[] = Object.values(PetState);

/** The saved gag memory: only gags that still exist, the newest few. */
function readRecent(v: unknown): PetStateId[] {
  if (!Array.isArray(v)) return [];
  const gags = GAGS.map((g) => g.state);
  return v
    .filter((id): id is PetStateId => gags.includes(id))
    .slice(-GAG_MEMORY);
}

/** A saved number per state that exists, each passed through `clean`. */
function readPerState(
  v: unknown,
  clean: (n: number) => number,
): Partial<Record<PetStateId, number>> {
  const out: Partial<Record<PetStateId, number>> = {};
  if (!isRec(v)) return out;
  for (const [id, value] of Object.entries(v)) {
    const n = num(value);
    if (n !== null && STATES.includes(id)) out[id as PetStateId] = clean(n);
  }
  return out;
}

/** A deck is 31 bits; a run count a whole number up to RUNS_MAX. */
const deckBits = (n: number): number => n & 0x7fffffff;
const runCount = (n: number): number => clamp(Math.floor(n), 0, RUNS_MAX);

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
  if (!isRec(raw)) return m;
  const schema = num(raw.schema);
  if (schema === null) return m;
  if (schema !== SCHEMA && !OLD_SCHEMAS.includes(schema)) return m;
  const look = lookOf(schema, raw.look);
  const stats = readStats(raw.stats);
  const battery = num(raw.battery);
  const savedAt = num(raw.savedAt);
  if (!look || !stats || battery === null || savedAt === null) return m;
  if (typeof raw.name !== "string") return m;

  m.name = cleanName(raw.name);
  m.look = look;
  // A save from before the pets had voices speaks with the default one.
  m.voice = cleanVoice(raw.voice);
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
  m.recentGags = readRecent(raw.recentGags);
  m.dealt = readPerState(raw.dealt, deckBits);
  m.runs = readPerState(raw.runs, runCount);
  const slight = STATES.find((id) => id === raw.slight) as
    PetStateId | undefined;
  if (slight && SCRIPTS[slight].slight) m.slight = slight;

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

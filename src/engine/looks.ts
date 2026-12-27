// What a pet can look like. A look is one string id per field: the head
// fields come from parts/heads.ts, the body fields from parts/bodies.ts,
// and every part combines with every other. Also the example pets offered
// on first launch; the owner picks or builds a look and types the name.

import { hasGlyph } from "./font.ts";
import { BODY_FIELDS } from "./parts/bodies.ts";
import { HEAD_FIELDS } from "./parts/heads.ts";
import { rand, randInt } from "./rng.ts";
import type { Look, LookField } from "./types.ts";
import { VOICES, type PetVoice } from "./voices.ts";

export type { Look, LookField, LookOption } from "./types.ts";

/** Every field of a look, head first: what a generic form shows. */
export const LOOK_FIELDS: readonly LookField[] = [
  ...HEAD_FIELDS,
  ...BODY_FIELDS,
];

export interface Example {
  readonly id: string;
  /** Suggested name, at most NAME_MAX characters. */
  readonly name: string;
  /** One line for the picker, in the page's voice. */
  readonly blurb: string;
  /** One of the ready-made voices; no two starters share one. */
  readonly voice: PetVoice;
  readonly look: Look;
}

export const NAME_MAX = 8;

/**
 * A look with nothing on it that somebody had to pick: what the starter
 * pets are spelled out from, and what a field falls back to when a save
 * names a part that is gone. Nobody ships looking like this.
 */
export const PLAIN_LOOK: Look = {
  species: "human",
  skin: "s1",
  hair: "black",
  hairStyle: "none",
  headwear: "none",
  accent: "yellow",
  facialHair: "none",
  eyes: "round",
  glasses: "none",
  hearing: "none",
  iris: "brown",
  marks: "none",
  earrings: "none",
  gear: "yellow",
  build: "slim",
  outfit: "tee",
  top: "mint",
  legStyle: "trousers",
  legs: "blue",
  mobility: "none",
};

const BASE = PLAIN_LOOK;

/**
 * The starter pets. Together they show the range of the parts, and each
 * is mixed against the pairing its most visible part would suggest.
 * Names are pet names, and a blurb is about taste and habits, never about
 * what the pet looks like: no line about food on a big body, none about
 * hours or rules on religious headwear.
 */
export const EXAMPLES: readonly Example[] = [
  {
    id: "pip",
    name: "PIP",
    blurb: "Has opinions about fonts",
    voice: VOICES.deadpan.voice,
    look: {
      ...BASE,
      skin: "s5",
      hair: "grey",
      hairStyle: "locs",
      facialHair: "stubble",
      eyes: "relaxed",
      glasses: "round",
      gear: "yellow",
      outfit: "sweater",
      top: "pink",
      legs: "charcoal",
    },
  },
  {
    id: "blip",
    name: "BLIP",
    blurb: "Reads the manual, then you",
    voice: VOICES.brisk.voice,
    look: {
      ...BASE,
      skin: "s2",
      headwear: "hijab",
      accent: "blue",
      eyes: "oval",
      iris: "green",
      marks: "freckles",
      glasses: "square",
      gear: "charcoal",
      build: "small",
      outfit: "hoodie",
      top: "orange",
      legs: "charcoal",
    },
  },
  {
    id: "riff",
    name: "RIFF",
    blurb: "Has a playlist for this",
    voice: VOICES.radio.voice,
    look: {
      ...BASE,
      skin: "s3",
      hair: "pink",
      hairStyle: "buzz",
      iris: "blue",
      marks: "mole",
      earrings: "hoops",
      gear: "mint",
      build: "round",
      outfit: "overalls",
      top: "yellow",
      legs: "purple",
      mobility: "wheelchair",
    },
  },
  {
    id: "zest",
    name: "ZEST",
    blurb: "Keeps score. Shares none",
    voice: VOICES.dry.voice,
    look: {
      ...BASE,
      headwear: "turban",
      accent: "pink",
      eyes: "small",
      iris: "amber",
      build: "round",
      outfit: "tunic",
      top: "mint",
      legs: "charcoal",
    },
  },
  {
    id: "kiwi",
    name: "KIWI",
    blurb: "Narrates its own snacks",
    voice: VOICES.bubbly.voice,
    look: {
      ...BASE,
      skin: "s6",
      hair: "blue",
      hairStyle: "braids",
      iris: "teal",
      earrings: "studs",
      gear: "mint",
      build: "small",
      outfit: "stripes",
      top: "red",
      legStyle: "shorts",
      legs: "charcoal",
      mobility: "prosthesis",
    },
  },
  {
    id: "fig",
    name: "FIG",
    blurb: "Up at five. Tells everyone",
    voice: VOICES.gruff.voice,
    look: {
      ...BASE,
      skin: "s4",
      hair: "darkbrown",
      hairStyle: "bun",
      facialHair: "full",
      eyes: "oval",
      iris: "grey",
      hearing: "implant",
      build: "broad",
      outfit: "hoodie",
      top: "green",
      legStyle: "skirt",
      legs: "purple",
    },
  },
  {
    id: "doodle",
    name: "DOODLE",
    blurb: "Sorts the books by colour",
    voice: VOICES.gentle.voice,
    look: {
      ...BASE,
      skin: "s5",
      hairStyle: "puffs",
      eyes: "relaxed",
      marks: "vitiligo",
      hearing: "aid",
      gear: "pink",
      build: "broad",
      outfit: "shirt",
      top: "white",
    },
  },
  {
    id: "crumb",
    name: "CRUMB",
    blurb: "Claps when the plane lands",
    voice: VOICES.excited.voice,
    look: {
      ...BASE,
      skin: "s3",
      hair: "ginger",
      hairStyle: "afro",
      headwear: "kippah",
      accent: "blue",
      facialHair: "moustache",
      iris: "green",
      top: "yellow",
      legStyle: "shorts",
      legs: "mint",
    },
  },
  {
    id: "socks",
    name: "SOCKS",
    blurb: "Knocks mugs off. On purpose",
    voice: VOICES.tiny.voice,
    look: {
      ...BASE,
      species: "cat",
      skin: "s2",
      hair: "grey",
      headwear: "beanie",
      accent: "orange",
      iris: "green",
      glasses: "round",
      gear: "yellow",
      build: "small",
      outfit: "kerchief",
      top: "red",
      legStyle: "socks",
      legs: "yellow",
    },
  },
  {
    id: "moss",
    name: "MOSS",
    blurb: "A plant. Needs you anyway",
    voice: VOICES.sleepy.voice,
    look: {
      ...BASE,
      species: "plant",
      skin: "s3",
      hair: "green",
      hairStyle: "sprout",
      eyes: "relaxed",
      outfit: "sweater",
      top: "orange",
      accent: "blue",
      legStyle: "socks",
      legs: "red",
    },
  },
];

export const DEFAULT_LOOK: Look = EXAMPLES[0]!.look;

/**
 * What the owner typed, as the screen can show it: upper case, only
 * characters both fonts have, no outer spaces, at most NAME_MAX long.
 */
export function cleanName(raw: string): string {
  const out: string[] = [];
  for (const ch of raw.toUpperCase().replace("ß", "SS")) {
    if (ch !== "~" && ch !== "<" && ch !== ">" && hasGlyph(ch)) out.push(ch);
  }
  return out.join("").trim().slice(0, NAME_MAX).trim();
}

/**
 * What a field takes when nothing valid was picked for it: its own "none"
 * where it can be off, else the plain look's. A stale save therefore
 * never grows a part the owner did not choose.
 */
export function fallbackOf(field: LookField): string {
  if (field.options.some((o) => o.id === "none")) return "none";
  const plain = PLAIN_LOOK[field.key];
  if (field.options.some((o) => o.id === plain)) return plain;
  return field.options[0]?.id ?? plain;
}

/**
 * A look from untrusted data (a save, a form): null when `raw` is not an
 * object; a field that is missing or names no option takes fallbackOf().
 */
export function cleanLook(raw: unknown): Look | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const rec = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const field of LOOK_FIELDS) {
    const id = rec[field.key];
    const ok = typeof id === "string" && field.options.some((o) => o.id === id);
    out[field.key] = ok ? (id as string) : fallbackOf(field);
  }
  return out as unknown as Look;
}

/** Fields whose first option is "none" stay empty this often. */
const NONE_CHANCE = 0.5;
const HUMAN_CHANCE = 0.6;

/**
 * A look picked by `seed`: the same seed always gives the same look. Every
 * field takes one of its own options, and every part combines with every
 * other, so there is nothing here the parts cannot draw.
 */
export function randomLook(seed: number): Look {
  const state = { seed: seed >>> 0 };
  const out: Record<string, string> = { ...DEFAULT_LOOK };
  for (const field of LOOK_FIELDS) {
    const options = field.options;
    let pick = options[randInt(state, options.length)];
    const first = options[0];
    if (field.key === "species") {
      if (rand(state) < HUMAN_CHANCE) pick = first;
    } else if (first?.id === "none" && field.key !== "hairStyle") {
      if (rand(state) < NONE_CHANCE) pick = first;
    }
    if (pick) out[field.key] = pick.id;
  }
  return out as unknown as Look;
}

// The example pets offered on first launch. The owner picks a look and types
// the name; the name here is only the suggestion shown in the empty field.

import { C } from "./palette.ts";
import { hasGlyph } from "./font.ts";
import type { Look } from "./types.ts";

export interface Example {
  readonly id: string;
  /** Suggested name, at most NAME_MAX characters. */
  readonly name: string;
  /** One line for the picker, in the page's voice. */
  readonly blurb: string;
  readonly look: Look;
}

export const NAME_MAX = 8;

export const EXAMPLES: readonly Example[] = [
  {
    id: "schatz",
    name: "SCHATZ",
    blurb: "Curls, glasses, one hoodie",
    look: {
      skin: C.SkinLight,
      hair: C.Brown,
      top: C.Green,
      legs: C.Indigo,
      hairStyle: "curls",
      glasses: true,
      beard: false,
      ears: false,
    },
  },
  {
    id: "mausi",
    name: "MAUSI",
    blurb: "Top knot, strong opinions",
    look: {
      skin: C.SkinTan,
      hair: C.Yellow,
      top: C.Pink,
      legs: C.Sky,
      hairStyle: "bun",
      glasses: false,
      beard: false,
      ears: false,
    },
  },
  {
    id: "hasi",
    name: "HASI",
    blurb: "Violet bob, cooler than you",
    look: {
      skin: C.Brown,
      hair: C.Violet,
      top: C.Yellow,
      legs: C.Grey,
      hairStyle: "bob",
      glasses: false,
      beard: false,
      ears: false,
    },
  },
  {
    id: "baerli",
    name: "BÄRLI",
    blurb: "All beard, no hair",
    look: {
      skin: C.SkinLight,
      hair: C.Orange,
      top: C.Red,
      legs: C.Slate,
      hairStyle: "none",
      glasses: false,
      beard: true,
      ears: false,
    },
  },
  {
    id: "spatz",
    name: "SPATZ",
    blurb: "Not sure what it is. Has ears",
    look: {
      skin: C.Mint,
      hair: C.Mint,
      top: C.Orange,
      legs: C.Violet,
      hairStyle: "none",
      glasses: false,
      beard: false,
      ears: true,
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

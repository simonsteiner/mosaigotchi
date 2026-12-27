// The soup's writing: its four scripts, the caption that follows the
// heat, and its menu item. The limits the screen sets are in dialogue.ts;
// dialogue.test.ts checks these lines with all the others.

import { C } from "../../palette.ts";
import { PetState, type Script } from "../../types.ts";

export const SOUP_SCRIPTS = {
  [PetState.SoupIntro]: {
    ms: 2500,
    next: PetState.SoupBlow,
    beats: [
      {
        at: 0,
        caption: "{N} HAS SOUP",
        face: "happy",
        pose: "hold",
        prop: "bowl",
        fx: "steam",
        tune: "soup",
      },
      { at: 500, say: "I cooked." },
      {
        at: 1300,
        extra: "bangs",
        sub: "IT IS LAVA",
        face: "shock",
        sfx: "sizzle",
        tone: C.Orange,
      },
    ],
  },
  [PetState.SoupBlow]: {
    ms: 0,
    beats: [{ at: 0, caption: "BLOW ON IT", sfx: "select", tone: C.Mint }],
  },
  [PetState.SoupDone]: {
    ms: 4500,
    beats: [
      {
        at: 0,
        caption: "LUKEWARM!",
        sub: "PERFECT.",
        face: "love",
        pose: "cheer",
        fx: "confetti",
        tune: "win",
        tone: C.Yellow,
        buzz: [30, 40, 30],
        stats: { fullness: 30, affection: 10 },
      },
      { at: 1200, say: "Lukewarm. Perfect." },
    ],
  },
  [PetState.SoupFail]: {
    ms: 4500,
    beats: [
      {
        at: 0,
        caption: "{N} ATE IT HOT",
        face: "shock",
        fx: "sweat",
        sfx: "sizzle",
        tone: C.Orange,
        stats: { fullness: 15, ego: -5 },
      },
      { at: 900, say: "No regrets. Some regrets." },
      { at: 2400, sub: "NO REGRETS", face: "cry" },
    ],
  },
} as const satisfies Partial<Record<string, Script>>;

/** The soup caption as the bowl cools: coolest first. */
export const SOUP_LINES = ["NEARLY SOUP", "STILL MAGMA", "BLOW ON IT"] as const;

/** Its item in the device's menu: a label of at most 8, and a prop. */
export const SOUP_MENU = { label: "SOUP", icon: "bowl" } as const;

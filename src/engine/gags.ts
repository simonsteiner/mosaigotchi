// The things the pet does on its own while idle. Each is a script: timed
// beats that set the caption, the face, a prop, a spoken line. Tune the
// comedy here; nothing else needs to change.
//
// Limits the screen sets (dialogue.test.ts checks them): a caption is at
// most two lines of 12 characters; one that opens with {N} gets the name as
// a line of its own, so what follows {N} fits one line of 12. A sub is at
// most 12 characters, a word on a big card at most 8.
//
// A reaction card (one word, then big: "") is explained in dialogue.ts.

import { C } from "./palette.ts";
import { REACTION_MS } from "./tuning.ts";
import { PetState, type Script } from "./types.ts";

/** What pops up beside the head at every hiccup. */
export const HICCUP_LINE = "HIC!";

export const GAG_SCRIPTS = {
  [PetState.Overthink]: {
    ms: 5200,
    variants: [
      ["YOU SAID 'K'", "You said, K. What does K mean."],
      ["WHY THE SIGH", "Why did you sigh. Was it me."],
      ["ARE WE OK?", "Are we okay. Be honest. Actually, do not."],
      ["YOU TYPED...", "You were typing. Then you stopped."],
    ],
    beats: [
      {
        at: 0,
        extra: "bubble",
        caption: "{N} OVERTHINKS",
        face: "down",
        sfx: "blip",
      },
      {
        at: 1800,
        sub: "{V0}",
        say: "{V1}",
        face: "sad",
        stats: { ego: -2 },
      },
    ],
  },
  [PetState.Hiccup]: {
    ms: 9000,
    on: { tap: PetState.HiccupCured },
    beats: [
      {
        at: 0,
        caption: "{N} HAS HICCUPS",
        sub: "TAP TO SCARE",
        pulse: true,
        face: "shock",
      },
    ],
  },
  [PetState.HiccupCured]: {
    ms: 3900,
    beats: [
      // The owner's tap, as the pet heard it.
      { at: 0, big: "BOO!", tone: C.Yellow, stats: { affection: 3 } },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} IS CURED",
        sub: "RUDE. THANKS",
        face: "happy",
        sfx: "confirm",
        tone: C.White,
      },
      { at: 1400, say: "Rude. Thank you." },
    ],
  },
  [PetState.Chore]: {
    ms: 8000,
    next: PetState.ChoreIgnored,
    on: { tap: PetState.ChorePraised },
    beats: [
      {
        at: 0,
        caption: "{N} WASHED 1 MUG",
        face: "smug",
        pose: "hold",
        prop: "mug",
        fx: "sparkle",
        sfx: "confirm",
      },
      {
        at: 1500,
        sub: "PRAISE NOW",
        pulse: true,
        say: "I washed one mug. Praise me.",
      },
    ],
  },
  [PetState.ChorePraised]: {
    ms: 3400,
    beats: [
      {
        at: 0,
        caption: "{N} IS A HERO",
        face: "love",
        pose: "cheer",
        fx: "sparkle",
        tune: "win",
        tone: C.Yellow,
        stats: { ego: 12 },
      },
      { at: 800, sub: "I KNOW", say: "I know." },
    ],
  },
  [PetState.ChoreIgnored]: {
    ms: 3400,
    beats: [
      {
        at: 0,
        extra: "cloud",
        caption: "{N} SAW THAT",
        face: "sad",
        zoom: true,
        sfx: "deny",
        stats: { ego: -5 },
      },
      { at: 1500, sub: "FINE.", say: "Fine.", zoom: false },
    ],
  },
  [PetState.HotTake]: {
    ms: 5200,
    variants: [
      ["SOUP IS JUST WET SALAD"],
      ["BEDS NEED SEAT BELTS"],
      ["PIGEONS KNOW THINGS"],
      ["MONDAY IS A RUMOUR"],
    ],
    beats: [
      {
        at: 0,
        extra: "speech",
        caption: "{N} HAS A TAKE",
        face: "smug",
        sfx: "select",
      },
      { at: 1400, big: "{V0}", say: "{V0}", tone: C.Yellow },
    ],
  },
  [PetState.Scroll]: {
    ms: 6500,
    beats: [
      {
        at: 0,
        caption: "{N} IS SCROLLING",
        face: "down",
        pose: "hold",
        prop: "phone",
      },
      { at: 1600, sub: "5 MORE MIN", say: "Five more minutes." },
      { at: 4200, sub: "IT IS 3 AM", face: "sleepy", fx: "zzz" },
    ],
  },
  [PetState.Deploy]: {
    ms: 6500,
    beats: [
      {
        at: 0,
        caption: "{N} DEPLOYED",
        face: "happy",
        pose: "hold",
        prop: "laptop",
        fx: "glyphs",
        sfx: "confirm",
      },
      {
        at: 1500,
        sub: "ON A FRIDAY",
        face: "shock",
        prop: "laptopRed",
        fx: "sweat",
        sfx: "alarm",
        tone: C.Red,
        buzz: [50, 50, 50],
      },
      { at: 3000, say: "It is fine. Probably." },
      { at: 4200, sub: "IT'S FINE", face: "smug" },
    ],
  },
  [PetState.Gift]: {
    ms: 6500,
    // What it found (the prop it holds), then its lines about it.
    variants: [
      [
        "rock",
        "FOUND A ROCK",
        "LOOK AT IT",
        "I found a rock. Look at it. It is the best rock.",
        "BEST ROCK",
      ],
      [
        "sock",
        "FOUND A SOCK",
        "IT WAS YOURS",
        "I found a sock. It was yours already. My pleasure.",
        "MY PLEASURE",
      ],
      [
        "key",
        "FOUND A KEY",
        "TO SOME DOOR",
        "I found a key. It opens a door. Some door. Good luck.",
        "GOOD LUCK",
      ],
      [
        "leaf",
        "FOUND A LEAF",
        "IT WAS FREE",
        "I found a leaf. It was free. You are worth it.",
        "WORTH IT",
      ],
    ],
    beats: [
      {
        at: 0,
        caption: "{N} {V1}",
        face: "love",
        pose: "hold",
        prop: "{V0}",
        fx: "sparkle",
        sfx: "heart",
        stats: { affection: 2 },
      },
      { at: 1400, sub: "{V2}", say: "{V3}" },
      { at: 4000, sub: "{V4}" },
    ],
  },
  [PetState.Adore]: {
    ms: 4600,
    beats: [
      {
        at: 0,
        caption: "{N} ADORES YOU",
        face: "love",
        fx: "hearts",
        sfx: "heart",
        tone: C.Pink,
        stats: { affection: 1 },
      },
      { at: 1200, say: "I adore you. Do not let it go to your head." },
      { at: 2600, sub: "A NORMAL AMT" },
    ],
  },
  [PetState.Dance]: {
    ms: 6200,
    beats: [
      {
        at: 0,
        caption: "{N} IS DANCING",
        face: "happy",
        pose: "dance",
        fx: "notes",
        tune: "dance",
        stats: { ego: 3 },
      },
      { at: 2800, sub: "NOBODY ASKED", say: "Nobody asked. You are welcome." },
    ],
  },
  [PetState.Trick]: {
    ms: 5200,
    // The move (its id in TRICK_MOVES of draw/play.ts, which knows how it
    // goes), the word for it, then what is said of it.
    variants: [
      ["flip", "FLIP", "TA-DAA", "Ta-daa. Please clap.", "PLEASE CLAP"],
      [
        "spin",
        "SPIN",
        "NAILED IT",
        "Nailed it. The floor moved, not me.",
        "FLOOR MOVED",
      ],
      [
        "roll",
        "ROLL",
        "ON PURPOSE",
        "That was on purpose. All of it.",
        "ALL OF IT",
      ],
    ],
    beats: [
      { at: 0, caption: "{N} DID A {V1}", face: "shock", sfx: "boing" },
      {
        at: 1100,
        sub: "{V2}",
        face: "happy",
        pose: "cheer",
        fx: "sparkle",
        say: "{V3}",
        tone: C.Yellow,
      },
      { at: 3000, sub: "{V4}" },
    ],
  },
  [PetState.Flirt]: {
    ms: 5200,
    beats: [
      {
        at: 0,
        extra: "spark",
        caption: "{N} WINKED",
        face: "blink",
        sfx: "heart",
      },
      { at: 600, extra: "none", face: "smug" },
      {
        at: 1500,
        sub: "WITH 2 EYES",
        say: "I winked. With both eyes. It still counts.",
      },
      { at: 3400, sub: "STILL COUNTS", face: "happy" },
    ],
  },
  [PetState.PatAsk]: {
    ms: 8000,
    on: { rub: PetState.Pat },
    beats: [
      {
        at: 0,
        extra: "hand",
        caption: "{N} WANTS PATS",
        sub: "RUB MY HEAD",
        pulse: true,
        face: "sad",
        sfx: "blip",
      },
      { at: 1200, say: "Pat me. This is not a drill." },
      { at: 6200, sub: "FORGET IT", face: "cry", stats: { affection: -3 } },
    ],
  },
} as const satisfies Partial<Record<string, Script>>;

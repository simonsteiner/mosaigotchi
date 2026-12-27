// Every line the pet shows or says, with its timing: the scripts of the
// care actions and the bigger modes. The idle gags are in gags.ts; the
// numbers that pace the simulation are in tuning.ts.
//
// Limits the 80 pixel screen sets (dialogue.test.ts checks them): a caption
// is at most two lines of 12 characters. One that opens with {N} gets the
// name as a line of its own, so what follows {N} fits one line of 12. A sub
// is at most 12 characters, a choice label at most 5, a menu label at most
// 8. A word on a big card is at most 8, and a card has at most four lines
// of big words and two smaller lines under them. What the two pets say on a
// visit goes in speech bubbles: words of at most 9, three lines of 9.
//
// A scene that answers a touch may open on a reaction card: one word for
// REACTION_MS (tuning.ts), then the beat that takes it down (big: "") and starts the
// scene. That beat sets the tone again, since a card and a caption share it.

import { GAG_SCRIPTS } from "./gags.ts";
import { C } from "./palette.ts";
import { REACTION_MS } from "./tuning.ts";
import {
  PetState,
  type PetStateId,
  type PropId,
  type Script,
} from "./types.ts";

const HOLD = { ms: 0, beats: [] } as const satisfies Script;

export const SCRIPTS: Readonly<Record<PetStateId, Script>> = {
  ...GAG_SCRIPTS,
  [PetState.Boot]: {
    ms: 1900,
    beats: [
      {
        at: 0,
        big: "MOSAIGOTCHI|POCKET PARTNER",
        tune: "boot",
        tone: C.Mint,
      },
    ],
  },
  [PetState.Adopt]: {
    ms: 0,
    beats: [{ at: 0, caption: "WHO IS THIS?", tone: C.Yellow }],
  },
  [PetState.Hello]: {
    ms: 4600,
    beats: [
      {
        at: 0,
        caption: "{N} MOVED IN",
        face: "happy",
        pose: "cheer",
        fx: "confetti",
        tune: "hello",
        buzz: [40],
      },
      { at: 900, say: "Hello. I live here now." },
      { at: 2600, sub: "NO TAKEBACKS", pose: "stand" },
    ],
  },
  [PetState.Return]: {
    ms: 4400,
    beats: [
      {
        at: 0,
        extra: "cloud",
        caption: "YOU WERE GONE",
        sub: "FOR {T}",
        face: "sad",
        sfx: "blip",
      },
      { at: 600, say: "You were gone. I counted." },
      { at: 2400, extra: "none", sub: "I COUNTED", face: "smug" },
    ],
  },
  [PetState.Idle]: HOLD,
  [PetState.Menu]: HOLD,
  [PetState.Dead]: HOLD,
  [PetState.Boop]: {
    ms: 700,
    on: { rub: PetState.Pat },
    beats: [
      {
        at: 0,
        sub: "BOOP",
        face: "happy",
        sfx: "blip",
        buzz: [15],
        stats: { affection: 1 },
      },
    ],
  },
  [PetState.Feed]: {
    ms: 0,
    variants: [
      ["APPLE", "apple"],
      ["CHEESE", "cheese"],
      ["COOKIE", "cookie"],
      ["NOODLES", "noodles"],
      ["PICKLE", "pickle"],
    ],
    beats: [
      { at: 0, caption: "{N} GETS A SNACK", face: "happy", sfx: "whoosh" },
    ],
  },
  [PetState.Pat]: {
    ms: 0,
    beats: [
      {
        at: 0,
        caption: "PAT PAT PAT",
        face: "love",
        fx: "hearts",
        tone: C.Pink,
      },
    ],
  },
  [PetState.PatEnd]: {
    ms: 2600,
    on: { rub: PetState.Pat },
    beats: [
      {
        at: 0,
        caption: "{N} WAS PATTED",
        sub: "DON'T STOP",
        face: "smug",
        say: "Do not stop.",
      },
    ],
  },
  [PetState.Style]: {
    ms: 3200,
    // Another tap, another outfit.
    on: { tap: PetState.Style },
    beats: [
      {
        at: 0,
        caption: "NEW OUTFIT",
        sub: "TAP FOR MORE",
        pulse: true,
        face: "smug",
        pose: "cheer",
        fx: "sparkle",
        sfx: "select",
      },
      { at: 1600, sub: "STUNNING", say: "Stunning. I know." },
    ],
  },
  [PetState.JokeTell]: {
    ms: 7200,
    next: PetState.JokeAsk,
    variants: [
      [
        "ARE YOU MY CHARGER?",
        "I PANIC WHEN YOU LEAVE",
        "Are you my charger?",
        "Because I panic when you leave.",
      ],
      [
        "KNOCK KNOCK.",
        "IT'S ME. I LIVE HERE.",
        "Knock knock.",
        "It is me. I live here.",
      ],
      [
        "WHY DID I CROSS THE ROAD?",
        "YOU WERE ON THE OTHER SIDE",
        "Why did I cross the road?",
        "You were on the other side.",
      ],
    ],
    beats: [
      { at: 0, caption: "{N} HAS A JOKE", face: "smug", sfx: "select" },
      { at: 1400, big: "{V0}", say: "{V2}", tone: C.Sky },
      { at: 4200, big: "{V1}", say: "{V3}", tone: C.Yellow },
    ],
  },
  [PetState.JokeAsk]: {
    ms: 0,
    choice: {
      yes: "HA HA",
      no: "NO",
      onYes: PetState.JokeYes,
      onNo: PetState.JokeNo,
      safe: "yes",
    },
    beats: [{ at: 0, caption: "YOU LAUGHED?", face: "happy", sfx: "select" }],
  },
  [PetState.JokeYes]: {
    ms: 4200,
    beats: [
      {
        at: 0,
        caption: "{N} IS HILARIOUS",
        face: "happy",
        pose: "cheer",
        fx: "sparkle",
        tune: "win",
        tone: C.Yellow,
        stats: { ego: 20, affection: 5 },
      },
      { at: 800, say: "I am hilarious." },
      { at: 2200, sub: "ON TOUR SOON" },
    ],
  },
  [PetState.JokeNo]: {
    ms: 5700,
    beats: [
      { at: 0, big: "OUCH.", tone: C.Sky, stats: { ego: -20 } },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} HAS WILTED",
        face: "cry",
        pose: "lie",
        sfx: "thud",
        buzz: [80],
        tone: C.White,
      },
      { at: 1600, say: "I have wilted. Water me with praise." },
      { at: 3300, sub: "IT'S FINE" },
    ],
  },
  [PetState.Shake]: {
    ms: 0,
    beats: [
      {
        at: 0,
        caption: "EARTHQUAKE!",
        face: "shock",
        sfx: "boing",
        tone: C.Red,
      },
      { at: 300, say: "Not the snacks!", pitch: 1.6 },
    ],
  },
  [PetState.Dizzy]: {
    ms: 5000,
    beats: [
      {
        at: 0,
        extra: "stars",
        caption: "{N} SAW THINGS",
        face: "dizzy",
        fx: "stars",
        stats: { fullness: -5 },
      },
      { at: 700, say: "I saw my whole life. It was short." },
      { at: 2800, sub: "LOST A SNACK" },
    ],
  },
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
  [PetState.Visit]: {
    ms: 11500,
    // A conversation: four lines in turn, the pet first, each as it stands
    // in the bubble and as it is spoken, then the card that sums it up.
    variants: [
      [
        "WE SHOULD HANG OUT",
        "We should hang out.",
        "TOTALLY",
        "Totally.",
        "SOON",
        "Soon.",
        "SO SOON",
        "So soon.",
        "PLANS MADE|NOBODY WILL FOLLOW UP",
      ],
      [
        "I HAVE NEWS",
        "I have news.",
        "ME TOO",
        "Me too.",
        "YOU FIRST",
        "You first.",
        "NO YOU",
        "No, you.",
        "BIG NEWS|STILL A SECRET",
      ],
      [
        "HOW ARE YOU",
        "How are you?",
        "FINE. YOU?",
        "Fine. You?",
        "FINE. YOU?",
        "Fine. You?",
        "FINE.",
        "Fine.",
        "CAUGHT UP|NOBODY IS FINE",
      ],
      [
        "COME ON IN",
        "Come on in.",
        "I CAN'T STAY",
        "I can not stay.",
        "YOU JUST CAME",
        "You just came.",
        "IT GOT LATE",
        "It got late.",
        "SHORT VISIT|A NEW RECORD",
      ],
    ],
    beats: [
      { at: 0, caption: "DING DONG", face: "shock", tune: "doorbell" },
      {
        at: 1800,
        caption: "{V0}",
        who: 0,
        face: "happy",
        say: "{V1}",
        pitch: 0.8,
      },
      { at: 3800, caption: "{V2}", who: 1, say: "{V3}", pitch: 1.5 },
      { at: 5300, caption: "{V4}", who: 0, say: "{V5}", pitch: 0.8 },
      { at: 6600, caption: "{V6}", who: 1, say: "{V7}", pitch: 1.5 },
      {
        at: 8000,
        big: "{V8}",
        fx: "confetti",
        tune: "win",
        tone: C.Yellow,
        stats: { ego: 10, affection: 5 },
      },
    ],
  },
  [PetState.BatteryLow]: {
    ms: 6500,
    next: PetState.BatteryLow,
    beats: [
      {
        at: 0,
        extra: "battery",
        caption: "{B}% BATTERY",
        face: "sad",
        sfx: "alarm",
        tone: C.Red,
        buzz: [60, 60, 60],
      },
      { at: 800, sub: "I SEE LIGHT", say: "I see a light. It is U S B C." },
      { at: 3200, sub: "IT'S USB-C", face: "sleepy" },
    ],
  },
  [PetState.Charged]: {
    ms: 4000,
    beats: [
      {
        at: 0,
        extra: "bolt",
        caption: "NEVER MIND.",
        face: "happy",
        pose: "cheer",
        prop: "bolt",
        sfx: "charge",
        tone: C.Green,
      },
      { at: 900, say: "Never mind. I am immortal." },
      { at: 2000, sub: "I'M IMMORTAL" },
    ],
  },
  [PetState.SpaceAsk]: {
    ms: 0,
    choice: {
      yes: "YES",
      no: "NO",
      onYes: PetState.SpaceSure,
      onNo: PetState.SpaceStay,
      safe: "no",
    },
    beats: [
      {
        at: 0,
        extra: "bangs",
        caption: "NEED SPACE?",
        face: "shock",
        sfx: "select",
      },
    ],
  },
  [PetState.SpaceSure]: {
    ms: 0,
    // The buttons have swapped sides: a double tap on the YES of the first
    // question lands on STAY. The face comes closer with the question.
    choice: {
      yes: "STAY",
      no: "GO",
      onYes: PetState.SpaceStay,
      onNo: PetState.Leaving,
      safe: "yes",
    },
    beats: [
      {
        at: 0,
        caption: "LAST CHANCE",
        face: "sad",
        zoom: true,
        sfx: "alarm",
        say: "Last chance. I am very calm about this.",
        tone: C.Orange,
      },
    ],
  },
  [PetState.SpaceStay]: {
    ms: 4300,
    beats: [
      { at: 0, big: "PHEW.", tone: C.Mint, stats: { affection: 5 } },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} KNEW IT",
        face: "smug",
        pose: "cheer",
        fx: "sparkle",
        sfx: "confirm",
        tone: C.White,
      },
      { at: 1600, say: "Knew it." },
      { at: 2500, sub: "OBVIOUSLY" },
    ],
  },
  [PetState.Leaving]: {
    ms: 11200,
    next: PetState.Gone,
    beats: [
      { at: 0, big: "OH.", tone: C.Sky },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} PACKED",
        face: "sad",
        pose: "walk",
        prop: "suitcase",
        fx: "rain",
        tune: "sad",
        tone: C.White,
      },
      { at: 2200, sub: "IT'S FINE", say: "It is fine. I am fine." },
      {
        at: 7700,
        big: "KEEP THE CHARGER|- {N}",
        say: "Keep the charger.",
        fx: "none",
        tone: C.Yellow,
      },
    ],
  },
  [PetState.Gone]: {
    ms: 0,
    choice: {
      yes: "YES",
      no: "NO",
      onYes: PetState.Adopt,
      onNo: PetState.Gone,
      safe: "no",
    },
    beats: [{ at: 0, caption: "ADOPT AGAIN?", prop: "tumbleweed" }],
  },
};

/** The idle caption for each mood; the FSM picks one from the stats. */
export const MOODS = {
  thriving: "{N} IS THRIVING",
  ok: "{N} IS COPING",
  hungry: "{N} IS HANGRY",
  lonely: "{N} FEELS UNSEEN",
  small: "{N} FEELS SMALL",
} as const;

/** What the feed scene says once the plate is empty. */
export const FEED_LINES = {
  more: "TAP FOR MORE",
  nice: "NICE. AGAIN?",
  full: "SO FULL",
  balloon: "{N} IS A BALLOON",
} as const;

/** The soup caption as the bowl cools: coolest first. */
export const SOUP_LINES = ["NEARLY SOUP", "STILL MAGMA", "BLOW ON IT"] as const;

/** What the adoption screen shows until a name is typed. */
export const ADOPT_PROMPT = "TYPE A NAME";

export interface MenuItem {
  /** At most 8 characters: it is set in the display font. */
  readonly label: string;
  readonly icon: Exclude<PropId, "none">;
  readonly go: PetStateId;
}

/** The on-device menu: swipe to browse, tap to start. */
export const MENU: readonly MenuItem[] = [
  { label: "FEED", icon: "apple", go: PetState.Feed },
  { label: "JOKE", icon: "speech", go: PetState.JokeTell },
  { label: "SOUP", icon: "bowl", go: PetState.SoupIntro },
  { label: "VISIT", icon: "bell", go: PetState.Visit },
  { label: "STYLE", icon: "shirt", go: PetState.Style },
  { label: "SPACE", icon: "suitcase", go: PetState.SpaceAsk },
];

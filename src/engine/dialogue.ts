// Every line the pet shows or says, with its timing: the scripts of the
// care actions and the bigger modes. The idle gags are in gags.ts, an
// activity with a folder of its own has its lines there (activities/), and
// the numbers that pace the simulation are in tuning.ts.
//
// Limits the 80 pixel screen sets (dialogue.test.ts checks them): a caption
// is at most two lines of 12 characters. One that opens with {N} gets the
// name as a line of its own, so what follows {N} fits one line of 12. A sub
// is at most 12 characters, a choice label at most 5, a menu label at most
// 8. A big card ("A|B") has A in big letters when each of its words is at
// most 8, on at most four lines, with B on two smaller lines of 12 under it.
// One longer word in A puts the whole card in the small letters, six lines
// of 12 in all. What the two pets say on a visit goes in speech bubbles:
// words of at most 9, three lines of 9.
//
// A scene that answers a touch may open on a reaction card: one word for
// REACTION_MS (tuning.ts), then the beat that takes it down (big: "") and starts the
// scene. That beat sets the tone again, since a card and a caption share it.
//
// {V0}, {V1}... are the columns of the row a run plays; gags.ts says how
// `variants` and `specials` choose it.

import { ACTIVITY_SCRIPTS } from "./activities/scripts.ts";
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
const WILTED = "I have wilted. Water me with praise.";

export const SCRIPTS: Readonly<Record<PetStateId, Script>> = {
  ...GAG_SCRIPTS,
  ...ACTIVITY_SCRIPTS,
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
      [
        "HOW MANY PETS TO CHANGE A BULB?",
        "NONE. I AM THE BULB.",
        "How many pets does it take to change a bulb?",
        "None. I am the bulb.",
      ],
      [
        "WHAT HAS 4 SIDES AND NO DOOR?",
        "MY HOUSE. HELP.",
        "What has four sides and no door?",
        "My house. Help.",
      ],
      [
        "A PET WALKS INTO A BAR.",
        "IT WAS THE EDGE OF THE SCREEN.",
        "A pet walks into a bar.",
        "It was the edge of the screen.",
      ],
      [
        "WHY DO I NEVER GET LOST?",
        "I AM 80 PIXELS WIDE.",
        "Why do I never get lost?",
        "I am eighty pixels wide.",
      ],
      [
        "I TOLD THE BATTERY A JOKE.",
        "IT DIED. TOUGH CROWD.",
        "I told the battery a joke.",
        "It died. Tough crowd.",
      ],
      [
        "I KNOW A JOKE ABOUT PIXELS.",
        "IT'S A BIT SQUARE.",
        "I know a joke about pixels.",
        "It is a bit square.",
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
    forgives: [PetState.JokeNo],
    variants: [
      ["I am hilarious.", "ON TOUR SOON"],
      ["I am hilarious. Tell your friends.", "TELL FRIENDS"],
      ["I am hilarious. I have six more.", "6 MORE READY"],
      ["I am hilarious. That laugh is mine now.", "KEEPING THAT"],
      ["Thank you. I am here all week. I live here.", "I LIVE HERE"],
    ],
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
      { at: 800, say: "{V0}" },
      { at: 2200, sub: "{V1}" },
    ],
  },
  [PetState.JokeNo]: {
    ms: 5700,
    slight: true,
    variants: [
      ["HAS WILTED", WILTED, "IT WAS ART"],
      ["HAS WILTED", WILTED, "TOUGH ROOM"],
      ["HAS WILTED", WILTED, "NEW ONE SOON"],
    ],
    // No laugh two and three times in a row.
    specials: [
      {
        run: 2,
        row: [
          "QUIT COMEDY",
          "I am quitting comedy. For one hour.",
          "FOR 1 HOUR",
        ],
      },
      {
        run: 3,
        row: [
          "IS A POET",
          "No more jokes. I am a poet now. Roses are red. You are mean.",
          "ONLY POEMS",
        ],
      },
    ],
    beats: [
      { at: 0, big: "OUCH.", tone: C.Sky, stats: { ego: -20 } },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} {V0}",
        face: "cry",
        pose: "lie",
        sfx: "thud",
        buzz: [80],
        tone: C.White,
      },
      { at: 1600, say: "{V1}" },
      { at: 3300, sub: "{V2}" },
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
      [
        "NICE PLACE",
        "Nice place.",
        "IT'S 80 PIXELS",
        "It is eighty pixels.",
        "COSY",
        "Cosy.",
        "NO CHAIRS",
        "No chairs.",
        "TOUR DONE|IT TOOK 4 SECONDS",
      ],
      [
        "YOU BUSY?",
        "You busy?",
        "BUSY. YOU?",
        "Busy. You?",
        "SO BUSY",
        "So busy.",
        "SAME",
        "Same.",
        "BOTH BUSY|NEITHER DID A THING",
      ],
      [
        "I BROUGHT SNACKS",
        "I brought snacks.",
        "FOR ME?",
        "For me?",
        "NO",
        "No.",
        "OH",
        "Oh.",
        "SNACKS|WERE NOT SHARED",
      ],
      [
        "NICE SCREEN",
        "Nice screen.",
        "THANKS. IT'S AMOLED",
        "Thanks. It is amoled.",
        "MINE TOO",
        "Mine too.",
        "WOW",
        "Wow.",
        "SMALL TALK|80 PIXELS OF IT",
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
      },
      { at: 3800, caption: "{V2}", who: 1, say: "{V3}" },
      { at: 5300, caption: "{V4}", who: 0, say: "{V5}" },
      { at: 6600, caption: "{V6}", who: 1, say: "{V7}" },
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

/** What the adoption screen shows until a name is typed. */
export const ADOPT_PROMPT = "TYPE A NAME";

export interface MenuItem {
  /** At most 8 characters: it is set in the display font. */
  readonly label: string;
  readonly icon: Exclude<PropId, "none">;
  readonly go: PetStateId;
}

/**
 * The device's menu, in its order: the core's own items, and the entry
 * state of an activity where that activity's item stands (the item itself
 * is in its folder). MENU in activities/index.ts is the list as shown.
 */
export const CORE_MENU: readonly (MenuItem | PetStateId)[] = [
  { label: "FEED", icon: "apple", go: PetState.Feed },
  { label: "JOKE", icon: "speech", go: PetState.JokeTell },
  PetState.SoupIntro,
  { label: "VISIT", icon: "bell", go: PetState.Visit },
  { label: "STYLE", icon: "shirt", go: PetState.Style },
  { label: "SPACE", icon: "suitcase", go: PetState.SpaceAsk },
];

/** What a voice says while the owner tries it in the creator, in turn. */
export const VOICE_LINES: readonly string[] = [
  "Hello. I live here now.",
  "I washed one mug. Praise me.",
  WILTED,
  "Never mind. I am immortal.",
];

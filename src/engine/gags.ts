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
//
// {V0}, {V1}... are the columns of the row a run plays. `variants` are
// dealt like cards (variety.ts), so more rows make a gag last longer.
// `specials` are rows for one certain run of the gag (the second rock) or
// for the next run after a slight (a joke nobody laughed at).

import { C } from "./palette.ts";
import { REACTION_MS } from "./tuning.ts";
import { PetState, type Script } from "./types.ts";

/** What pops up beside the head at every hiccup. */
export const HICCUP_LINE = "HIC!";

/** What the first mug and the first rock always play. */
const FIRST_MUG = [
  "WASHED 1 MUG",
  "JUST THE ONE",
  "I washed one mug. Praise me.",
] as const;
const FIRST_ROCK = [
  "rock",
  "FOUND A ROCK",
  "LOOK AT IT",
  "I found a rock. Look at it. It is the best rock.",
  "BEST ROCK",
] as const;

export const GAG_SCRIPTS = {
  [PetState.Overthink]: {
    ms: 5200,
    variants: [
      ["YOU SAID 'K'", "You said, K. What does K mean."],
      ["WHY THE SIGH", "Why did you sigh. Was it me."],
      ["ARE WE OK?", "Are we okay. Be honest. Actually, do not."],
      ["YOU TYPED...", "You were typing. Then you stopped."],
      ["WHO IS WIFI", "Who is Wi-Fi. You keep asking if they are here."],
      ["YOU YAWNED", "You yawned while I was talking. I was not even talking."],
      ["OTHER SCREEN", "You have another screen. I have seen you look at it."],
      ["THAT 'HMM'", "You said hmm. Good hmm, or bad hmm."],
      ["NO EMOJI?", "You wrote okay. No emoji. Full stop."],
      ["1 TAP TODAY", "One tap today. Yesterday it was two. I keep a chart."],
      ["YOU LAUGHED", "You laughed. At the phone. What did it say."],
      ["SEEN AT 9:41", "You saw it at nine forty one. It is nine forty two."],
    ],
    specials: [
      {
        after: PetState.JokeNo,
        row: ["YOU SAID NO", "You said no. To the joke. I wrote it for you."],
      },
      {
        after: PetState.ChoreIgnored,
        row: [
          "THE MUG...",
          "I washed a mug. You said nothing. I am still there.",
        ],
      },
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
    variants: [
      ["RUDE. THANKS", "Rude. Thank you."],
      ["DO IT AGAIN", "That was awful. Do it again."],
      ["NOT SCARED", "I was not scared. I chose to jump."],
      ["PULSE: 200", "My pulse is two hundred. But no hiccups."],
    ],
    beats: [
      // The owner's tap, as the pet heard it.
      { at: 0, big: "BOO!", tone: C.Yellow, stats: { affection: 3 } },
      {
        at: REACTION_MS,
        big: "",
        caption: "{N} IS CURED",
        sub: "{V0}",
        face: "happy",
        sfx: "confirm",
        tone: C.White,
      },
      { at: 1400, say: "{V1}" },
    ],
  },
  [PetState.Chore]: {
    ms: 8000,
    next: PetState.ChoreIgnored,
    on: { tap: PetState.ChorePraised },
    // The first mug is not in the deck: it says "1", and the count goes on.
    variants: [
      [
        "MOVED A MUG",
        "NEARER SINK",
        "I moved the mug nearer to the sink. Progress.",
      ],
      [
        "SOAKED A MUG",
        "SINCE MONDAY",
        "The mug is soaking. Since Monday. It is a process.",
      ],
      [
        "FOUND A MUG",
        "IT WAS MINE",
        "I found a mug. It was mine. From spring.",
      ],
      [
        "RINSED A MUG",
        "COUNTS AS 2",
        "I rinsed a mug. That counts as two chores.",
      ],
      [
        "DRIED A MUG",
        "BY WAVING IT",
        "I dried a mug. By waving it. Praise me.",
      ],
    ],
    specials: [
      { run: 1, row: FIRST_MUG },
      {
        run: 2,
        row: ["WASHED MUG 2", "A STREAK", "Two mugs. That is a streak."],
      },
      {
        run: 5,
        row: [
          "WASHED MUG 5",
          "WHO USES 5",
          "Five mugs. Who is using five mugs.",
        ],
      },
      {
        run: 10,
        row: ["RETIRED", "FROM MUGS", "Ten mugs. I am retiring. From mugs."],
      },
    ],
    beats: [
      {
        at: 0,
        caption: "{N} {V0}",
        face: "smug",
        pose: "hold",
        prop: "mug",
        fx: "sparkle",
        sfx: "confirm",
      },
      { at: 1500, sub: "{V1}", say: "{V2}" },
      // What to do about it: a tap is the praise.
      { at: 4200, sub: "PRAISE NOW", pulse: true },
    ],
  },
  [PetState.ChorePraised]: {
    ms: 3400,
    forgives: [PetState.ChoreIgnored],
    variants: [
      ["I KNOW", "I know."],
      ["TELL PEOPLE", "Tell people."],
      ["FRAME IT", "Frame it."],
    ],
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
      { at: 800, sub: "{V0}", say: "{V1}" },
    ],
  },
  [PetState.ChoreIgnored]: {
    ms: 3400,
    slight: true,
    variants: [
      ["SAW THAT", "FINE.", "Fine."],
      ["SAW THAT", "NOTED.", "Noted."],
      ["SAW THAT", "WOW. OK.", "Wow. Okay."],
    ],
    // Praise withheld two and three times in a row.
    specials: [
      { run: 2, row: ["SAW THAT", "THAT'S TWO", "That is two."] },
      { run: 3, row: ["KEEPS COUNT", "THAT'S THREE", "Three. I keep count."] },
    ],
    beats: [
      {
        at: 0,
        extra: "cloud",
        caption: "{N} {V0}",
        face: "sad",
        zoom: true,
        sfx: "deny",
        stats: { ego: -5 },
      },
      { at: 1500, sub: "{V1}", say: "{V2}", zoom: false },
    ],
  },
  [PetState.HotTake]: {
    ms: 5200,
    variants: [
      ["SOUP IS JUST WET SALAD"],
      ["BEDS NEED SEAT BELTS"],
      ["PIGEONS KNOW THINGS"],
      ["MONDAY IS A RUMOUR"],
      ["TOAST IS BREAD WITH A PAST"],
      ["STAIRS ARE JUST RUDE FLOORS"],
      ["FLOOR IS A BIG SHELF"],
      ["A PUDDLE IS A POND IN BETA"],
      ["CLOUDS ARE RAIN ON A BREAK"],
      ["THE MOON IS JUST SHOWING OFF"],
      ["DUCKS HAVE IT SORTED"],
      ["TUESDAY HAS NO PLOT"],
      ["EMAIL IS HOMEWORK FOR ADULTS"],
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
    variants: [
      ["5 MORE MIN", "Five more minutes.", "IT IS 3 AM"],
      ["RESEARCH", "This is research.", "ON OTTERS"],
      [
        "ONE RECIPE",
        "I am saving a recipe. I will cook none of them.",
        "RECIPE 212",
      ],
      [
        "WHO IS THIS",
        "Who is this person. Why do I know their dog's name.",
        "DOG: BISCUIT",
      ],
      ["JUST 1 VIDEO", "Just one video.", "IT WAS 40"],
      ["PHONE AT 2%", "My phone is dying. I know how it feels.", "SAME, PHONE"],
    ],
    beats: [
      {
        at: 0,
        caption: "{N} IS SCROLLING",
        face: "down",
        pose: "hold",
        prop: "phone",
      },
      { at: 1600, sub: "{V0}", say: "{V1}" },
      { at: 4200, sub: "{V2}", face: "sleepy", fx: "zzz" },
    ],
  },
  [PetState.Deploy]: {
    ms: 6500,
    variants: [
      ["ON A FRIDAY", "It is fine. Probably.", "IT'S FINE"],
      ["NO BACKUP", "Backups are for people with doubts.", "NO DOUBTS"],
      ["AT 4:59 PM", "And now I am going home.", "BYE"],
      [
        "1 LINE FIX",
        "It was one line. What could one line do.",
        "IT DID A LOT",
      ],
      ["NO TESTS", "The tests were slowing me down.", "SO FAST NOW"],
      ["TO PROD", "I tested it. In my head.", "IN MY HEAD"],
    ],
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
        sub: "{V0}",
        face: "shock",
        prop: "laptopRed",
        fx: "sweat",
        sfx: "alarm",
        tone: C.Red,
        buzz: [50, 50, 50],
      },
      { at: 3000, say: "{V1}" },
      { at: 4200, sub: "{V2}", face: "smug" },
    ],
  },
  [PetState.Gift]: {
    ms: 6500,
    // What it found (the prop it holds), then its lines about it. It
    // keeps count of the rocks, and only of those.
    counts: "rock",
    specials: [
      { run: 1, row: FIRST_ROCK },
      {
        run: 2,
        row: [
          "rock",
          "FOUND ROCK 2",
          "THEY'RE SHY",
          "Rock two. They have not spoken yet.",
          "NOT A WORD",
        ],
      },
      {
        run: 3,
        row: [
          "rock",
          "HAS 3 ROCKS",
          "A ROCK BAND",
          "Three rocks. That is a band. A rock band.",
          "NO DRUMMER",
        ],
      },
      {
        run: 5,
        row: [
          "rock",
          "HAS 5 ROCKS",
          "NEED A SHELF",
          "Five rocks. We need a shelf. Or a bigger screen.",
          "MORE SCREEN",
        ],
      },
      {
        run: 10,
        row: [
          "rock",
          "BUILT A WALL",
          "ROCK 10 FITS",
          "Ten rocks. I built a wall. You are on my side of it.",
          "OUR SIDE",
        ],
      },
    ],
    variants: [
      FIRST_ROCK,
      [
        "rock",
        "FOUND A ROCK",
        "SAME ROCK",
        "I found a rock. It is the same rock. Still good.",
        "STILL GOOD",
      ],
      [
        "rock",
        "RATED A ROCK",
        "9 OUT OF 10",
        "Nine out of ten. One point off. It is a rock.",
        "IT IS A ROCK",
      ],
      [
        "rock",
        "NAMED A ROCK",
        "MEET ROCK",
        "I named the rock. Meet Rock. It took three days.",
        "TOOK 3 DAYS",
      ],
      [
        "rock",
        "KEPT A ROCK",
        "IT'S WARM",
        "I kept it in my pocket. It is warm now. It is yours.",
        "IT'S YOURS",
      ],
      [
        "rock",
        "HAS A ROCK",
        "FOR YOU",
        "This is for you. I will watch you love it.",
        "LOVE IT NOW",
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
    variants: [
      ["I adore you. Do not let it go to your head.", "A NORMAL AMT"],
      ["I like you more than soup. I love soup.", "ABOVE SOUP"],
      ["I would give you my last percent.", "LAST PERCENT"],
      [
        "You are my favourite. Out of everyone I can see from here.",
        "OUT OF ONE",
      ],
      [
        "I made a list of things I like. It is short. You are on it twice.",
        "ON IT TWICE",
      ],
      ["I counted your taps. All of them.", "ALL OF THEM"],
    ],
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
      { at: 1200, say: "{V0}" },
      { at: 2600, sub: "{V1}" },
    ],
  },
  [PetState.Dance]: {
    ms: 6200,
    variants: [
      ["NOBODY ASKED", "Nobody asked. You are welcome."],
      ["ONE MOVE", "I have one move. You are looking at it."],
      ["FOR THE FANS", "This one is for the fans. Hello, fan."],
      ["STRETCHING", "I am not dancing. I am stretching. To music."],
      ["NO REFUNDS", "This show is free. No refunds."],
    ],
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
      { at: 2800, sub: "{V0}", say: "{V1}" },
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
      [
        "flip",
        "FLIP",
        "SCORE: 9.5",
        "The judges say nine point five. I am the judges.",
        "I'M THE JURY",
      ],
      [
        "roll",
        "ROLL",
        "NO REPLAYS",
        "Nailed it. Do not check the replay.",
        "DON'T CHECK",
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
    variants: [
      [
        "WITH 2 EYES",
        "I winked. With both eyes. It still counts.",
        "STILL COUNTS",
      ],
      ["AT YOU", "That was for you. Not the lamp.", "NOT THE LAMP"],
      ["FRAME 2 OF 2", "My wink has two frames. I used both.", "USED BOTH"],
      ["SLOWLY", "That was a slow wink. Some call it a nap.", "NOT A NAP"],
      ["NO DUST", "It was a wink. There was no dust in my eye.", "MAYBE DUST"],
    ],
    beats: [
      {
        at: 0,
        extra: "spark",
        caption: "{N} WINKED",
        face: "blink",
        sfx: "heart",
      },
      { at: 600, extra: "none", face: "smug" },
      { at: 1500, sub: "{V0}", say: "{V1}" },
      { at: 3400, sub: "{V2}", face: "happy" },
    ],
  },
  [PetState.PatAsk]: {
    ms: 8000,
    on: { rub: PetState.Pat },
    variants: [
      ["Pat me. This is not a drill.", "FORGET IT"],
      ["Pats are free today. Today only.", "OFFER ENDED"],
      ["My head is right here. It is not busy.", "NOW IT IS"],
      ["I checked. My head is still unpatted.", "UNPATTED"],
      ["One pat. I will not tell anyone.", "NEVER MIND"],
    ],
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
      { at: 1200, say: "{V0}" },
      { at: 6200, sub: "{V1}", face: "cry", stats: { affection: -3 } },
    ],
  },
} as const satisfies Partial<Record<string, Script>>;

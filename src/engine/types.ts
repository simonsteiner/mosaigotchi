// Shared types of the pet engine. Everything under src/engine/ is plain
// TypeScript with no browser or framework import, so each module maps onto a
// C translation unit on the device. No TS enums (the tests run by stripping
// types): a const object plus a union stands in for a C enum.

/** Logical screen size: a 48 x 48 pixel matrix. */
export const SCREEN = 48;

/** An index into the fixed 16 colour palette (palette.ts). */
export type ColorIndex =
  0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

/** Sprite pixel codes: 0 to 15 are palette colours, the rest are below. */
export const PX = {
  Skin: 16,
  Hair: 17,
  Top: 18,
  Legs: 19,
  Clear: 255,
} as const;

export interface SpriteFrame {
  readonly w: number;
  readonly h: number;
  /** Row-major pixel codes, w * h long. */
  readonly data: Uint8Array;
}

export const PetState = {
  Boot: "BOOT",
  Adopt: "ADOPT",
  Hello: "HELLO",
  Return: "RETURN",
  Idle: "IDLE",
  Menu: "MENU",
  Boop: "BOOP",
  Feed: "FEED",
  Pat: "PAT",
  PatEnd: "PAT_END",
  PatAsk: "PAT_ASK",
  Style: "STYLE",
  Adore: "ADORE",
  Dance: "DANCE",
  Trick: "TRICK",
  Flirt: "FLIRT",
  Overthink: "OVERTHINK",
  Hiccup: "HICCUP",
  HiccupCured: "HICCUP_CURED",
  Chore: "CHORE",
  ChorePraised: "CHORE_PRAISED",
  ChoreIgnored: "CHORE_IGNORED",
  HotTake: "HOT_TAKE",
  Scroll: "SCROLL",
  Deploy: "DEPLOY",
  Gift: "GIFT",
  JokeTell: "JOKE_TELL",
  JokeAsk: "JOKE_ASK",
  JokeYes: "JOKE_YES",
  JokeNo: "JOKE_NO",
  Shake: "SHAKE",
  Dizzy: "DIZZY",
  SoupIntro: "SOUP_INTRO",
  SoupBlow: "SOUP_BLOW",
  SoupDone: "SOUP_DONE",
  SoupFail: "SOUP_FAIL",
  Visit: "VISIT",
  BatteryLow: "BATTERY_LOW",
  Charged: "CHARGED",
  Dead: "DEAD",
  SpaceAsk: "SPACE_ASK",
  SpaceSure: "SPACE_SURE",
  SpaceStay: "SPACE_STAY",
  Leaving: "LEAVING",
  Gone: "GONE",
} as const;
export type PetStateId = (typeof PetState)[keyof typeof PetState];

/** The three needs, each 0 to 100. */
export interface PetStats {
  fullness: number;
  affection: number;
  ego: number;
}
export type StatKey = keyof PetStats;

export type HairStyle =
  "none" | "curls" | "bob" | "bun" | "buzz" | "long" | "tuft";

/** How a pet looks: palette colours for the sprite slots, plus extras. */
export interface Look {
  skin: ColorIndex;
  hair: ColorIndex;
  top: ColorIndex;
  legs: ColorIndex;
  hairStyle: HairStyle;
  glasses: boolean;
  beard: boolean;
  ears: boolean;
}

export type FaceId =
  | "neutral"
  | "blink"
  | "happy"
  | "sad"
  | "cry"
  | "dizzy"
  | "love"
  | "shock"
  | "smug"
  | "sleepy"
  | "chewA"
  | "chewB"
  | "down";

export type PoseId = "stand" | "cheer" | "walk" | "hold" | "lie" | "dance";

export type PropId =
  | "none"
  | "cheese"
  | "cookie"
  | "noodles"
  | "pickle"
  | "mug"
  | "phone"
  | "laptop"
  | "laptopRed"
  | "rock"
  | "bowl"
  | "suitcase"
  | "bubble"
  | "bolt"
  | "tumbleweed"
  | "bell"
  | "speech"
  | "heart"
  | "heartSmall"
  | "star"
  | "arrow"
  | "shirt";

export type FxId =
  | "none"
  | "hearts"
  | "sparkle"
  | "sweat"
  | "zzz"
  | "steam"
  | "confetti"
  | "stars"
  | "notes";

export type SfxId =
  | "blip"
  | "select"
  | "confirm"
  | "deny"
  | "crunch"
  | "heart"
  | "hic"
  | "boing"
  | "whoosh"
  | "alarm"
  | "charge"
  | "sizzle"
  | "thud";

export type TuneId =
  "boot" | "win" | "sad" | "soup" | "doorbell" | "hello" | "dance";

/** What the hardware reports to the engine, in logical screen pixels. */
export type HardwareInputEvent =
  | { type: "tap"; x: number; y: number }
  /** +1 is "next": the finger moves left, or the right arrow key. */
  | { type: "swipe"; step: -1 | 1 }
  | { type: "rub"; x: number; y: number }
  | { type: "usb"; plugged: boolean };

/** Continuous sensor readings, sampled once per tick. */
export interface SensorFrame {
  /** Microphone level, 0 to 1 (RMS, scaled). */
  mic: number;
  /** True while the accelerometer reads a shake. */
  shaking: boolean;
  /** 1, 10 or 60: speeds up decay, battery and the gag scheduler. */
  timeScale: number;
}

/** What the engine asks the hardware to do. */
export type Effect =
  | { kind: "say"; text: string; pitch: number }
  | { kind: "sfx"; id: SfxId }
  | { kind: "tune"; id: TuneId }
  | { kind: "buzz"; pattern: readonly number[] }
  | { kind: "save" };

/** One timed step of a script: comedic pacing lives in these offsets. */
export interface Beat {
  /** Milliseconds after the state was entered. */
  at: number;
  /** Top text, small font, at most two lines of 12. */
  caption?: string;
  /** Bottom text, small font, one line of 12. */
  sub?: string;
  /** Full-screen text card; "A|B" sets B below in the small font. */
  big?: string;
  /** Spoken by the deadpan voice. */
  say?: string;
  /** Voice pitch, 0 (low) to 2 (high); 1 when left out. */
  pitch?: number;
  sfx?: SfxId;
  tune?: TuneId;
  /** Vibration pattern in ms: on, off, on. */
  buzz?: readonly number[];
  face?: FaceId;
  pose?: PoseId;
  prop?: PropId;
  fx?: FxId;
  /** Caption colour; white when left out. */
  tone?: ColorIndex;
  /** Who is talking in a two pet scene: 0 the pet, 1 the visitor. */
  who?: 0 | 1;
  /** True for a close-up: the face fills the screen. */
  zoom?: boolean;
  /** Added to the stats, then clamped to 0 to 100. */
  stats?: Partial<PetStats>;
}

export interface Choice {
  /** Left button label, at most 5 characters. */
  yes: string;
  /** Right button label, at most 5 characters. */
  no: string;
  onYes: PetStateId;
  onNo: PetStateId;
  /** The button the cursor starts on: the one that changes nothing. */
  safe: "yes" | "no";
}

export interface Script {
  readonly beats: readonly Beat[];
  /** Length in ms; 0 holds the state until an input or the FSM moves on. */
  readonly ms: number;
  /** State entered when the script runs out; IDLE when left out. */
  readonly next?: PetStateId;
  readonly choice?: Choice;
  /** Lines the placeholders {V0}, {V1}, {V2} pick from, one row per run. */
  readonly variants?: readonly (readonly string[])[];
}

/** What is on stage right now: the last value each beat field set. */
export interface Stage {
  caption: string;
  sub: string;
  big: string;
  face: FaceId;
  pose: PoseId;
  prop: PropId;
  fx: FxId;
  tone: ColorIndex;
  who: 0 | 1;
  zoom: boolean;
}

/** The whole pet. Plain data, so it copies, saves and ports to a C struct. */
export interface PetModel {
  name: string;
  look: Look;
  stats: PetStats;
  /** Battery charge, 0 to 100. */
  battery: number;
  plugged: boolean;
  state: PetStateId;
  /** Milliseconds since the state was entered. */
  stateMs: number;
  /** Index of the next beat to fire. */
  beat: number;
  stage: Stage;
  /** Which row of the script's variants this run uses. */
  variant: number;
  /** Scaled idle time since the last gag. */
  idleMs: number;
  /** Scaled idle time at which the next gag starts. */
  nextGagMs: number;
  lastGag: PetStateId;
  /** State of the pseudo random generator (rng.ts). */
  seed: number;
  /** Menu item under the cursor. */
  menu: number;
  /** Choice cursor: 0 is the left button. */
  cursor: 0 | 1;
  /** Soup heat, 1 (lava) to 0 (lukewarm). */
  heat: number;
  /** General purpose timer of the current state, in ms. */
  timer: number;
  /** How long the shake sensor has read true without a break, in ms. */
  shakeMs: number;
  /** Snacks in the air: their y position, -1 when free. */
  snacks: [number, number, number];
  /** Which example look the visiting friend wears. */
  visitor: number;
  /** True while the display is rotated 180 degrees (microphone side up). */
  flip: boolean;
  /** How long the page was closed, for the welcome back line. */
  awayMs: number;
  /** True once the pet has packed and gone; cleared by the next adoption. */
  left: boolean;
  /** The owner's own lines for the "has a take" gag. */
  takes: string[];
}

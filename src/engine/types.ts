// Shared types of the pet engine. Everything under src/engine/ is plain
// TypeScript with no browser or framework import, so each module maps onto a
// C translation unit on the device. No TS enums (the tests run by stripping
// types): a const object plus a union stands in for a C enum.

import type { BodyLook } from "./parts/bodies.ts";
import type { HeadLook } from "./parts/heads.ts";
import type { PetVoice } from "./voices.ts";

/** Logical screen size: an 80 x 80 pixel matrix (6 device pixels a cell). */
export const SCREEN = 80;

/** An index into the fixed 32 colour palette (palette.ts): 0 to 31. */
export type ColorIndex = number;

/** The seven materials a look recolours, in slot order. */
export const SLOTS = [
  "skin",
  "hair",
  "top",
  "legs",
  "accent",
  "gear",
  "tone",
] as const;
export type SlotName = (typeof SLOTS)[number];

/**
 * Sprite pixel codes. 0 to 31 are palette colours. A slot takes three codes
 * from its base: + 0 rim light, + 1 flat fill, + 2 shade band. The five
 * single codes take their colour from the look (Line, Blush, Iris, Patch)
 * or from what is already drawn under them (Shade).
 */
export const PX = {
  Skin: 32,
  Hair: 35,
  Top: 38,
  Legs: 41,
  Accent: 44,
  Gear: 47,
  /** The picked skin tone itself: muzzle and paws, or the clay of a pot. */
  Tone: 50,
  /** The skin tone's feature line: brows, closed mouths. */
  Line: 53,
  /** The skin tone's blush. */
  Blush: 54,
  /** The look's iris colour. */
  Iris: 55,
  /** A soft shadow: darkens whatever is under it by one step. */
  Shade: 56,
  /** A patch of lighter skin, fur or leaf: the look's patch colour. */
  Patch: 57,
  Clear: 255,
} as const;

/** First slot code; code = SLOT_BASE + slot * 3 + shade. */
export const SLOT_BASE = 32;
export const SLOT_END = 53;

export interface SpriteFrame {
  readonly w: number;
  readonly h: number;
  /** Row-major pixel codes, w * h long. */
  readonly data: Uint8Array;
}

/** A sprite and where it sits from the top left corner of the head. */
export interface Part extends SpriteFrame {
  readonly x: number;
  readonly y: number;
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

/**
 * How a pet looks: one string id per field, head fields (parts/heads.ts)
 * and body fields (parts/bodies.ts) together. Plain data.
 */
export interface Look extends HeadLook, BodyLook {}

/** One choice of a look field: a part, or a colour with its swatch. */
export interface LookOption {
  readonly id: string;
  /** Plain and neutral: what it is, never who it is for. */
  readonly label: string;
  /** A palette index, for a colour field. */
  readonly swatch?: ColorIndex;
}

/** One field of a look, as a generic form can show it. */
export interface LookField {
  readonly key: keyof Look;
  readonly label: string;
  /** What the field is called on a species where it colours something else. */
  readonly labelOn?: Partial<Record<HeadLook["species"], string>>;
  /** "swatch": a row of colours. "pick": a list of named parts. */
  readonly kind: "swatch" | "pick";
  readonly options: readonly LookOption[];
}

/** Parts in draw order, in two layers: behind and in front of the other half. */
export interface Layers {
  back: Part[];
  front: Part[];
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
  | "apple"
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
  | "shirt"
  | "sock"
  | "key"
  | "leaf";

/** A slot of the run's variant row, where a beat takes its prop from it. */
export type PropSlot = `{V${number}}`;

export type FxId =
  | "none"
  | "hearts"
  | "sparkle"
  | "sweat"
  | "zzz"
  | "steam"
  | "confetti"
  | "stars"
  | "notes"
  | "rain"
  | "glyphs";

/**
 * One small thing beside the pet's head; each has a case in drawExtras
 * (draw/extras.ts), which does not compile with one missing.
 */
export const EXTRA_IDS = [
  "none",
  "bubble",
  "speech",
  "bolt",
  "battery",
  "hand",
  "cloud",
  "stars",
  "spark",
  "bangs",
] as const;
export type ExtraId = (typeof EXTRA_IDS)[number];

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
  /**
   * `pitch` colours this one line (1 is as the voice is), `room` is how
   * long in ms until the scene moves on; 0 when nothing waits for it.
   */
  | { kind: "say"; text: string; voice: PetVoice; pitch: number; room: number }
  | { kind: "sfx"; id: SfxId }
  | { kind: "tune"; id: TuneId }
  | { kind: "buzz"; pattern: readonly number[] }
  | { kind: "save" };

/** One timed step of a script: comedic pacing lives in these offsets. */
export interface Beat {
  /** Milliseconds after the state was entered. */
  at: number;
  /**
   * Top text, at most two lines of 12. One that opens with "{N}" shows
   * the name as its own bold line, so the rest must fit one line of 12.
   */
  caption?: string;
  /**
   * Bottom text, one line of 12, on the band that rises over the pet's
   * feet (in a speech bubble while the pet is leaving).
   */
  sub?: string;
  /** True when this beat's sub asks for a touch: it pulses (PULSE_MS). */
  pulse?: boolean;
  /**
   * Full-screen text card in the display font; "A|B" sets B below, smaller.
   * "" takes the card down again: one word for some 700 ms in front of a
   * scene is the beat between an answer and what it causes.
   */
  big?: string;
  /** Spoken by the deadpan voice. */
  say?: string;
  /** Pitch of this line, 0 (low) to 2 (high); 1, the voice's own, when left out. */
  pitch?: number;
  sfx?: SfxId;
  tune?: TuneId;
  /** Vibration pattern in ms: on, off, on. */
  buzz?: readonly number[];
  face?: FaceId;
  pose?: PoseId;
  /** A prop, or the slot of the variant row that names one: "{V0}". */
  prop?: PropId | PropSlot;
  fx?: FxId;
  /**
   * Puts an extra beside the head; "none" takes it away again. It shows
   * where the stage draws the pet whole, not in a scene with a picture of
   * its own, behind a card or in a close-up.
   */
  extra?: ExtraId;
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

/** What a hand does on the screen: the events a tick brings in. */
export type TouchDeed = "tap" | "swipe" | "rub";

/** What an owner can do to the device; doing() in activities/activity.ts. */
export type Deed = TouchDeed | "blow" | "shake";

/**
 * A row a script plays in place of a dealt variant: on its `run`th run
 * (run 2 is the second time), or once after the owner's last slight was
 * the state `after`. It has the columns of the script's variant rows.
 */
export interface Special {
  readonly run?: number;
  readonly after?: PetStateId;
  readonly row: readonly string[];
}

export interface Script {
  readonly beats: readonly Beat[];
  /** Length in ms; 0 holds the state until an input or the FSM moves on. */
  readonly ms: number;
  /** State entered when the script runs out; IDLE when left out. */
  readonly next?: PetStateId;
  readonly choice?: Choice;
  /** Where a touch leads: { tap: PetState.HiccupCured }. Not with a choice. */
  readonly on?: Partial<Record<TouchDeed, PetStateId>>;
  /** Lines the placeholders {V0} to {V9} pick from, one row per run. */
  readonly variants?: readonly (readonly string[])[];
  /**
   * Rows for a certain run or after a slight. The state counts its runs,
   * those the owner was around for (AROUND_UNTOUCHED in tuning.ts).
   */
  readonly specials?: readonly Special[];
  /**
   * When set, only a run counts whose dealt row opens with this cell: the
   * gift counts its rocks, not its socks. A special then takes that row's
   * place.
   */
  readonly counts?: string;
  /**
   * True when the owner let the pet down here: it will bring that up,
   * unless nobody was around (AROUND_UNTOUCHED in tuning.ts).
   */
  readonly slight?: boolean;
  /**
   * States whose run count starts over, and whose slight is settled, when
   * a touch brought the pet here; a choice that timed out forgives nothing.
   */
  readonly forgives?: readonly PetStateId[];
}

/** What is on stage right now: the last value each beat field set. */
export interface Stage {
  caption: string;
  /** True when the caption opens with the pet's name ("{N} ..."). */
  named: boolean;
  sub: string;
  /** True while the sub pulses: the beat that set it asks for a touch. */
  pulse: boolean;
  big: string;
  /** The state's clock when the card was set: it builds from there. */
  bigAt: number;
  face: FaceId;
  pose: PoseId;
  prop: PropId;
  fx: FxId;
  extra: ExtraId;
  tone: ColorIndex;
  who: 0 | 1;
  zoom: boolean;
}

/** The whole pet. Plain data, so it copies, saves and ports to a C struct. */
export interface PetModel {
  name: string;
  look: Look;
  voice: PetVoice;
  stats: PetStats;
  /** Battery charge, 0 to 100. */
  battery: number;
  plugged: boolean;
  state: PetStateId;
  /** Milliseconds since the state was entered. */
  stateMs: number;
  /**
   * Real ms since a meter last moved with no scene to show it (the cable
   * going in or out, a hand on the lab's sliders); stops at METERS_MS.
   */
  newsMs: number;
  /** Index of the next beat to fire. */
  beat: number;
  stage: Stage;
  /** Which row of the script's variants this run uses. */
  variant: number;
  /** Which of the script's specials this run plays instead; -1 for none. */
  special: number;
  /**
   * How often each state with specials has run with the owner around
   * (variety.ts). In C, an array with a number per state.
   */
  runs: Partial<Record<PetStateId, number>>;
  /** The slight the pet has not brought up yet; IDLE when there is none. */
  slight: PetStateId;
  /** Scaled idle time since the last gag. */
  idleMs: number;
  /** Scaled idle time at which the next gag starts. */
  nextGagMs: number;
  /** The last GAG_MEMORY gags the pet started on its own, newest last. */
  recentGags: PetStateId[];
  /**
   * Gags since the owner last touched the device, for the longer waits.
   * A question nobody answered counts as one.
   */
  untouched: number;
  /**
   * Per state with variants: a bit for each row already played in this
   * round of its deck (variety.ts).
   */
  dealt: Partial<Record<PetStateId, number>>;
  /** State of the pseudo random generator (rng.ts). */
  seed: number;
  /** Menu item under the cursor. */
  menu: number;
  /** Choice cursor: 0 is the left button. */
  cursor: 0 | 1;
  /**
   * Four numbers for the activity that is on: zeroed when a state is
   * entered, and each activity names the slots it uses (SOUP_HEAT).
   */
  scratch: number[];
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

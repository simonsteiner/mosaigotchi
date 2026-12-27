// How a pet sounds: a tone and four settings of 0 to 10, plain data that
// saves with the pet. A tone is a voice of the speech model or two of them
// mixed; settingsOf() turns a voice into the numbers the speech engine
// takes, so the device and the page sound alike. Also the ready-made
// voices the creator offers, one of which each starter pet speaks with.

import { rand, randInt } from "./rng.ts";

export interface PetVoice {
  /** One of TONES. */
  tone: string;
  /** 0 low to 10 high; 5 is the tone's own pitch. */
  pitch: number;
  /** 0 small to 10 big: how large a creature it sounds like. */
  size: number;
  /** 0 flat to 10 lively: how much the melody moves. */
  life: number;
  /** 0 slow to 10 quick. */
  pace: number;
}

export type VoiceDial = Exclude<keyof PetVoice, "tone">;

export const DIAL_MAX = 10;
const DIAL_MID = 5;

export interface Tone {
  readonly id: string;
  /** What it sounds like, never who it is for. */
  readonly label: string;
  /** Two of the model's eight voices, and the share of the second. */
  readonly mix: readonly [a: number, b: number, share: number];
  /** Brings the tones to one loudness: they differ by some 12 dB. */
  readonly gain: number;
  /** Brings a tone that drawls to the pace of the others. */
  readonly rate: number;
}

/** From low to high, as measured over the pet's own lines. */
export const TONES: readonly Tone[] = [
  { id: "gravel", label: "Gravel", mix: [3, 3, 0], gain: 1, rate: 1 },
  { id: "felt", label: "Felt", mix: [1, 5, 0.5], gain: 1, rate: 1 },
  { id: "cork", label: "Cork", mix: [5, 5, 0], gain: 0.6, rate: 1 },
  { id: "chalk", label: "Chalk", mix: [2, 3, 0.4], gain: 1.7, rate: 1 },
  { id: "linen", label: "Linen", mix: [5, 0, 0.5], gain: 0.7, rate: 1 },
  { id: "copper", label: "Copper", mix: [7, 4, 0.3], gain: 1.35, rate: 1 },
  { id: "tin", label: "Tin", mix: [2, 2, 0], gain: 2.1, rate: 1 },
  { id: "honey", label: "Honey", mix: [4, 4, 0], gain: 1.4, rate: 1.2 },
  { id: "amber", label: "Amber", mix: [6, 7, 0.5], gain: 0.85, rate: 1 },
  { id: "glass", label: "Glass", mix: [0, 6, 0.5], gain: 0.6, rate: 1 },
];

/** The four dials, with what their two ends are called. */
export const DIALS: readonly {
  readonly key: VoiceDial;
  readonly label: string;
  readonly low: string;
  readonly high: string;
}[] = [
  { key: "pitch", label: "Pitch", low: "Low", high: "High" },
  { key: "size", label: "Size", low: "Tiny", high: "Huge" },
  { key: "life", label: "Delivery", low: "Flat", high: "Lively" },
  { key: "pace", label: "Pace", low: "Slow", high: "Quick" },
];

function voice(
  tone: string,
  pitch: number,
  size: number,
  life: number,
  pace: number,
): PetVoice {
  return { tone, pitch, size, life, pace };
}

export interface VoiceExample {
  readonly id: string;
  readonly label: string;
  readonly voice: PetVoice;
}

function example(id: string, label: string, v: PetVoice): VoiceExample {
  return { id, label, voice: v };
}

/** The ready-made voices, to take as they are or to start from. */
export const VOICES = {
  deadpan: example("deadpan", "Deadpan", voice("felt", 5, 5, 1, 6)),
  brisk: example("brisk", "Brisk", voice("chalk", 7, 5, 1, 8)),
  radio: example("radio", "Radio", voice("copper", 5, 5, 4, 7)),
  dry: example("dry", "Dry", voice("honey", 3, 5, 1, 5)),
  bubbly: example("bubbly", "Bubbly", voice("glass", 7, 3, 4, 9)),
  gruff: example("gruff", "Gruff", voice("gravel", 3, 7, 1, 5)),
  gentle: example("gentle", "Gentle", voice("linen", 5, 5, 1, 4)),
  excited: example("excited", "Excited", voice("amber", 6, 5, 9, 8)),
  tiny: example("tiny", "Tiny", voice("tin", 7, 1, 1, 6)),
  sleepy: example("sleepy", "Sleepy", voice("cork", 2, 7, 0, 2)),
} as const satisfies Record<string, VoiceExample>;

/** The same as a list, in the order the creator shows them. */
export const VOICE_EXAMPLES: readonly VoiceExample[] = Object.values(VOICES);

/** What a save from before the pets had voices speaks with. */
export const DEFAULT_VOICE: PetVoice = VOICES.deadpan.voice;

/** What the speech engine takes for one line. */
export interface VoiceSettings {
  readonly mix: readonly [a: number, b: number, share: number];
  /** Added to the logarithm of the pitch; 0.058 is a semitone. */
  readonly shift: number;
  /** -1 takes the melody away, 0 leaves it, 1 doubles it. */
  readonly widen: number;
  /** How fast it talks; 1 is the model's own pace. */
  readonly speed: number;
  /**
   * How fast the finished sound is played: above 1 is a smaller creature.
   * The line is spoken slower by as much, so it lasts the same.
   */
  readonly play: number;
  readonly gain: number;
}

export function settingsOf(v: PetVoice): VoiceSettings {
  const tone = TONES.find((t) => t.id === v.tone) ?? TONES[0]!;
  return {
    mix: tone.mix,
    shift: (v.pitch - DIAL_MID) * 0.06,
    widen: v.life / DIAL_MID - 1,
    speed: tone.rate * (0.95 + v.pace * 0.05),
    play: Math.pow(2, (DIAL_MID - v.size) * 0.08),
    gain: tone.gain,
  };
}

/** The engine takes no speed outside these. */
export const SPEED_MIN = 0.5;
export const SPEED_MAX = 2;
/** A line is never hurried more than this: past it, words go missing. */
const HURRY_MAX = 1.5;

/**
 * The speed at which a line fits its scene: `speed` itself when the `ms`
 * it takes then fit into `room` (0 is all the time there is), else faster.
 * This is why the pace can be the owner's to set.
 */
export function fitSpeed(speed: number, ms: number, room: number): number {
  const over = room > 0 && ms > room ? ms / room : 1;
  // A little more than needed: a sound never gets shorter than one frame,
  // so a line shrinks less than its speed says.
  const hurry = over > 1 ? Math.min(HURRY_MAX, over * 1.03) : 1;
  return Math.min(SPEED_MAX, Math.max(SPEED_MIN, speed * hurry));
}

/** Two voices that sound the same. */
export function sameVoice(a: PetVoice, b: PetVoice): boolean {
  return a.tone === b.tone && DIALS.every((d) => a[d.key] === b[d.key]);
}

function dial(raw: unknown, fallback: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.min(DIAL_MAX, Math.max(0, Math.round(raw)));
}

/**
 * A voice from untrusted data (a save, a form). Never fails: what is
 * missing or names nothing takes the default voice's value.
 */
export function cleanVoice(raw: unknown): PetVoice {
  if (typeof raw !== "object" || raw === null) return { ...DEFAULT_VOICE };
  const rec = raw as Record<string, unknown>;
  const out = { ...DEFAULT_VOICE };
  if (TONES.some((t) => t.id === rec.tone)) out.tone = rec.tone as string;
  for (const { key } of DIALS) out[key] = dial(rec[key], out[key]);
  return out;
}

/** A voice picked by `seed`: any tone, the dials short of their ends. */
export function randomVoice(seed: number): PetVoice {
  const state = { seed: seed >>> 0 };
  const out = { ...DEFAULT_VOICE };
  out.tone = TONES[randInt(state, TONES.length)]?.id ?? out.tone;
  for (const { key } of DIALS) {
    out[key] = 1 + Math.round(rand(state) * (DIAL_MAX - 2));
  }
  return out;
}

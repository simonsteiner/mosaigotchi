// The pet's music and sound effects, as data: note lists and pitch slides a
// two channel beeper can play. hal/audio.ts plays them with Web Audio; on
// the device the same tables drive a PWM buzzer.

import type { SfxId, TuneId } from "./types.ts";

export interface Tune {
  /** Length of one unit in ms. */
  readonly unitMs: number;
  readonly wave: "square" | "triangle";
  /** Flat pairs: MIDI note (0 is a rest), then its length in units. */
  readonly notes: readonly number[];
}

export const TUNES: Readonly<Record<TuneId, Tune>> = {
  // A quick rising arpeggio: the screen is on.
  boot: {
    unitMs: 90,
    wave: "square",
    notes: [72, 1, 76, 1, 79, 1, 84, 2, 79, 1, 84, 3],
  },
  hello: {
    unitMs: 110,
    wave: "square",
    notes: [67, 1, 72, 1, 76, 1, 79, 2, 76, 1, 81, 1, 79, 3],
  },
  // Under a second, so it never talks over the line that follows it.
  win: {
    unitMs: 100,
    wave: "square",
    notes: [72, 1, 72, 1, 79, 2, 76, 1, 79, 1, 84, 3],
  },
  // Slow, falling, minor: about six seconds of walking away.
  sad: {
    unitMs: 380,
    wave: "triangle",
    notes: [69, 2, 67, 1, 65, 1, 64, 3, 0, 1, 62, 2, 64, 1, 60, 1, 57, 4],
  },
  soup: {
    unitMs: 130,
    wave: "square",
    notes: [76, 1, 79, 1, 76, 1, 72, 1, 74, 1, 77, 1, 74, 1, 71, 1, 72, 3],
  },
  doorbell: {
    unitMs: 300,
    wave: "triangle",
    notes: [76, 2, 72, 3],
  },
  dance: {
    unitMs: 140,
    wave: "square",
    notes: [
      60, 1, 0, 1, 67, 1, 64, 1, 0, 1, 67, 1, 69, 2, 67, 1, 0, 1, 64, 1, 62, 1,
      60, 1, 62, 1, 64, 2, 60, 1, 0, 1, 67, 1, 64, 1, 0, 1, 67, 1, 72, 2, 71, 1,
      69, 1, 67, 2, 72, 3,
    ],
  },
};

export interface Sfx {
  readonly wave: "square" | "triangle" | "noise";
  /** Pitch at the start, in Hz; for noise, the centre of the band. */
  readonly f0: number;
  /** Pitch at the end: the sound slides from f0 to f1. */
  readonly f1: number;
  readonly ms: number;
  /** Loudness, 0 to 1, before the master volume. */
  readonly vol: number;
}

export const SFX: Readonly<Record<SfxId, Sfx>> = {
  blip: { wave: "square", f0: 880, f1: 880, ms: 50, vol: 0.6 },
  select: { wave: "square", f0: 660, f1: 990, ms: 80, vol: 0.6 },
  confirm: { wave: "square", f0: 523, f1: 1046, ms: 140, vol: 0.7 },
  deny: { wave: "square", f0: 330, f1: 165, ms: 200, vol: 0.7 },
  crunch: { wave: "noise", f0: 2400, f1: 900, ms: 70, vol: 0.9 },
  heart: { wave: "triangle", f0: 784, f1: 1175, ms: 150, vol: 0.9 },
  hic: { wave: "square", f0: 300, f1: 900, ms: 90, vol: 0.7 },
  boing: { wave: "triangle", f0: 200, f1: 600, ms: 220, vol: 1 },
  whoosh: { wave: "noise", f0: 600, f1: 1800, ms: 200, vol: 0.35 },
  alarm: { wave: "square", f0: 880, f1: 440, ms: 300, vol: 0.8 },
  charge: { wave: "triangle", f0: 330, f1: 1320, ms: 400, vol: 1 },
  sizzle: { wave: "noise", f0: 5000, f1: 3000, ms: 500, vol: 0.5 },
  thud: { wave: "triangle", f0: 120, f1: 50, ms: 180, vol: 1 },
};

/** Frequency of a MIDI note in Hz (69 is the A at 440). */
export function midiHz(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

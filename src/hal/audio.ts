// The buzzer of the simulator: plays the tunes and sound effects of
// engine/tunes.ts with Web Audio oscillators, the way a two channel beeper
// would. Nothing is sampled; every sound is a square, a triangle or noise.

import { SFX, TUNES, midiHz } from "../engine/tunes.ts";
import type { SfxId, TuneId } from "../engine/types.ts";

const MASTER = 0.12;
/** A square wave carries more energy than a triangle at the same peak. */
const SQUARE_TRIM = 0.5;
const ATTACK_S = 0.005;
const RELEASE_S = 0.015;

type Wave = "square" | "triangle" | "noise";

export interface ChipAudio {
  /** Creates or resumes the audio context; call from a user gesture. */
  unlock(): void;
  /** The page's one AudioContext, or null before the first unlock. */
  context(): AudioContext | null;
  sfx(id: SfxId): void;
  /** Starts a tune; one that is still playing stops. */
  tune(id: TuneId): void;
  /** One square beep, `delayMs` from now; the node, so it can be stopped. */
  tone(
    hz: number,
    delayMs: number,
    ms: number,
    vol: number,
  ): AudioScheduledSourceNode | null;
  /** Stops the tune. Effects are too short to be worth stopping. */
  stop(): void;
  setMuted(muted: boolean): void;
  muted(): boolean;
}

interface LegacyWindow {
  webkitAudioContext?: typeof AudioContext;
}

export function createAudio(): ChipAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let muted = false;
  let tuneNodes: AudioScheduledSourceNode[] = [];

  function unlock(): void {
    if (!ctx) {
      // Built here and not at load: a context made before a gesture starts
      // suspended and logs a warning.
      const Ctor =
        window.AudioContext ??
        (window as unknown as LegacyWindow).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  /** The context when a sound may play right now, else null. */
  function live(): AudioContext | null {
    return ctx && master && !muted && ctx.state === "running" ? ctx : null;
  }

  function noiseBuffer(c: AudioContext): AudioBuffer {
    if (!noise) {
      noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noise;
  }

  /** Schedules one sound sliding from f0 to f1, with a click-free envelope. */
  function play(
    wave: Wave,
    f0: number,
    f1: number,
    startS: number,
    durS: number,
    vol: number,
  ): AudioScheduledSourceNode | null {
    const c = live();
    if (!c || !master || durS <= 0) return null;
    const end = startS + durS;
    const gain = c.createGain();
    const peak = vol * (wave === "square" ? SQUARE_TRIM : 1);
    gain.gain.setValueAtTime(0, startS);
    gain.gain.linearRampToValueAtTime(peak, startS + ATTACK_S);
    gain.gain.setValueAtTime(
      peak,
      Math.max(startS + ATTACK_S, end - RELEASE_S),
    );
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(master);

    let node: AudioScheduledSourceNode;
    let pitch: AudioParam;
    let tail: AudioNode;
    if (wave === "noise") {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      src.loop = true;
      const band = c.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 0.8;
      src.connect(band);
      node = src;
      pitch = band.frequency;
      tail = band;
    } else {
      const osc = c.createOscillator();
      osc.type = wave;
      node = osc;
      pitch = osc.frequency;
      tail = osc;
    }
    pitch.setValueAtTime(Math.max(f0, 1), startS);
    if (f1 !== f0) pitch.exponentialRampToValueAtTime(Math.max(f1, 1), end);
    tail.connect(gain);
    node.onended = () => {
      tail.disconnect();
      gain.disconnect();
    };
    node.start(startS);
    node.stop(end + 0.02);
    return node;
  }

  function stop(): void {
    for (const node of tuneNodes) {
      try {
        node.stop();
      } catch {
        // Already ended.
      }
    }
    tuneNodes = [];
  }

  function sfx(id: SfxId): void {
    const c = live();
    if (!c) return;
    const s = SFX[id];
    play(s.wave, s.f0, s.f1, c.currentTime, s.ms / 1000, s.vol);
  }

  function tune(id: TuneId): void {
    stop();
    const c = live();
    if (!c) return;
    const t = TUNES[id];
    let at = c.currentTime + 0.02;
    for (let i = 0; i + 1 < t.notes.length; i += 2) {
      const note = t.notes[i] ?? 0;
      const dur = ((t.notes[i + 1] ?? 1) * t.unitMs) / 1000;
      if (note > 0) {
        const hz = midiHz(note);
        // A touch short of the full length, so repeated notes stay apart.
        const node = play(t.wave, hz, hz, at, dur * 0.92, 0.7);
        if (node) tuneNodes.push(node);
      }
      at += dur;
    }
  }

  function tone(
    hz: number,
    delayMs: number,
    ms: number,
    vol: number,
  ): AudioScheduledSourceNode | null {
    const c = live();
    if (!c) return null;
    return play(
      "square",
      hz,
      hz,
      c.currentTime + delayMs / 1000,
      ms / 1000,
      vol,
    );
  }

  function setMuted(next: boolean): void {
    muted = next;
    if (ctx && master) {
      master.gain.setTargetAtTime(next ? 0 : MASTER, ctx.currentTime, 0.01);
    }
    if (next) stop();
  }

  return {
    unlock,
    context: () => ctx,
    sfx,
    tune,
    tone,
    stop,
    setMuted,
    muted: () => muted,
  };
}

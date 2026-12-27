// The page's side of the speaking voice: starts the worker that makes the
// sound (speechWorker.ts), once and only when somebody is there to hear
// it, and plays what comes back through the page's audio context. Where
// the engine will not start, voice.ts babbles instead.

import type { PetVoice } from "../engine/voices.ts";

/** One line to say. */
export interface Line {
  readonly text: string;
  readonly voice: PetVoice;
  /** Added to the pitch for this line alone, as in VoiceSettings.shift. */
  readonly lift: number;
  /** Ms until the scene moves on; 0 when nothing waits for it. */
  readonly room: number;
}

export type ToSpeech =
  | { kind: "load"; base: string }
  | ({ kind: "say"; id: number; hz: number } & Line);

export type FromSpeech =
  | { kind: "ready" }
  | { kind: "failed"; why: string }
  | { kind: "sound"; id: number; samples: Float32Array };

export type SpeechState = "idle" | "loading" | "ready" | "failed";

export interface Speech {
  /** Fetches the voice, some 2.7 MB; after a failure it tries again. */
  load(): void;
  state(): SpeechState;
  /** Says a line at once, over any other; false when it cannot. */
  say(line: Line): boolean;
  stop(): void;
  dispose(): void;
}

/**
 * Where the files are. The number goes up with every change to them, since
 * browsers keep them for a year (public/_headers).
 */
const BASE = "/voice/1/";
/** Against the beeps, which are quiet (MASTER in audio.ts). */
const LEVEL = 0.7;
/** Head start before the first sound, so the next piece is there in time. */
const LEAD_S = 0.05;
const FADE_S = 0.01;

/**
 * `onSettled` runs when the voice is ready and when it has failed, which can
 * also happen later, in the middle of a line. `lost` is true when a line was
 * asked for and nothing of it was heard.
 */
export type CreateSpeech = (
  context: () => AudioContext | null,
  onSettled: (lost: boolean) => void,
) => Speech;

export const createSpeech: CreateSpeech = (context, onSettled) => {
  let worker: Worker | null = null;
  let state: SpeechState = "idle";
  let gone = false;
  /** The line that may sound; pieces of any other are dropped. */
  let current = 0;
  /** True from asking for that line until its first piece is here. */
  let due = false;
  let playing: { out: GainNode; nodes: AudioBufferSourceNode[] } | null = null;
  let playedTo = 0;

  function ready(): void {
    if (state !== "loading") return;
    state = "ready";
    onSettled(false);
  }

  /** The engine is gone, whether it never started or broke on a line. */
  function fail(why: string): void {
    if (state !== "loading" && state !== "ready") return;
    console.warn("The pet's voice does not run:", why);
    state = "failed";
    worker?.terminate();
    worker = null;
    const lost = due;
    due = false;
    onSettled(lost);
  }

  function stop(): void {
    current++;
    due = false;
    const ctx = context();
    if (!ctx || !playing) return;
    const { out, nodes } = playing;
    playing = null;
    out.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 3);
    for (const node of nodes) node.stop(ctx.currentTime + FADE_S * 2);
    setTimeout(() => out.disconnect(), 100);
  }

  function play(samples: Float32Array): void {
    const ctx = context();
    if (!ctx || samples.length === 0) return;
    if (!playing) {
      const out = ctx.createGain();
      out.gain.value = LEVEL;
      out.connect(ctx.destination);
      playing = { out, nodes: [] };
      playedTo = 0;
    }
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples);
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(playing.out);
    // A piece that comes too late starts as soon as it can.
    if (playedTo < ctx.currentTime) playedTo = ctx.currentTime + LEAD_S;
    node.start(playedTo);
    playedTo += buffer.duration;
    playing.nodes.push(node);
  }

  function load(): void {
    if (gone || state === "loading" || state === "ready") return;
    state = "loading";
    try {
      worker = new Worker(new URL("./speechWorker.ts", import.meta.url), {
        type: "module",
      });
    } catch (e) {
      fail(String(e));
      return;
    }
    worker.addEventListener("error", (e) => fail(e.message));
    worker.addEventListener("message", (e: MessageEvent<FromSpeech>) => {
      const m = e.data;
      if (m.kind === "ready") ready();
      else if (m.kind === "failed") fail(m.why);
      else if (m.id === current) {
        due = false;
        play(m.samples);
      }
    });
    const base = new URL(BASE, location.href).href;
    worker.postMessage({ kind: "load", base } satisfies ToSpeech);
  }

  return {
    load,
    state: () => state,
    say(line) {
      const ctx = context();
      if (state !== "ready" || !worker || ctx?.state !== "running") {
        return false;
      }
      stop();
      due = true;
      const id = current;
      const hz = ctx.sampleRate;
      worker.postMessage({ kind: "say", id, hz, ...line } satisfies ToSpeech);
      return true;
    },
    stop,
    dispose() {
      stop();
      worker?.terminate();
      worker = null;
      gone = true;
      state = "failed";
    },
  };
};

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
  | { kind: "sound"; id: number; samples: Float32Array }
  | { kind: "done"; id: number };

export type SpeechState = "idle" | "loading" | "ready" | "failed";

export interface Speech {
  /** Fetches the voice, if that has not begun: some 2.7 MB. */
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

/** `onSettled` runs once, when the voice is ready or has failed. */
export function createSpeech(
  context: () => AudioContext | null,
  onSettled: () => void,
): Speech {
  let worker: Worker | null = null;
  let state: SpeechState = "idle";
  /** The line that may sound; pieces of any other are dropped. */
  let current = 0;
  let playing: { out: GainNode; nodes: AudioBufferSourceNode[] } | null = null;
  let playedTo = 0;

  function settle(next: "ready" | "failed"): void {
    if (state !== "loading") return;
    state = next;
    if (next === "failed") {
      worker?.terminate();
      worker = null;
    }
    onSettled();
  }

  function stop(): void {
    current++;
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
    if (state !== "idle") return;
    state = "loading";
    try {
      worker = new Worker(new URL("./speechWorker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      settle("failed");
      return;
    }
    worker.addEventListener("error", () => settle("failed"));
    worker.addEventListener("message", (e: MessageEvent<FromSpeech>) => {
      const m = e.data;
      if (m.kind === "ready") settle("ready");
      else if (m.kind === "failed") {
        console.warn("The pet's voice did not start:", m.why);
        settle("failed");
      } else if (m.kind === "sound" && m.id === current) play(m.samples);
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
      state = "failed";
    },
  };
}

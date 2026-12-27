// The bridge between the 24 FPS simulation and the page around it. The
// loop publishes a small read-only snapshot a few times a second; the DOM
// code subscribes and is told only when a value in it actually changed, so
// nothing on the page reacts to every frame.

import { PetState, type PetStateId, type PetStats } from "../engine/types.ts";
import type { SceneBlock } from "../app/controls.ts";
import type { SpeechState } from "../hal/speech.ts";
import type { VoiceMode } from "../hal/types.ts";

export type TimeScale = 1 | 10 | 60;

export interface SimSnapshot {
  readonly state: PetStateId;
  /** A name is set and the adoption screen is not showing. */
  readonly adopted: boolean;
  readonly name: string;
  /** Whole numbers, 0 to 100. */
  readonly stats: Readonly<PetStats>;
  /** Whole percent. */
  readonly battery: number;
  readonly plugged: boolean;
  /** Microphone level, 0 to 1 in steps of 0.05. */
  readonly mic: number;
  readonly micOn: boolean;
  readonly motionOn: boolean;
  readonly muted: boolean;
  readonly voice: VoiceMode;
  /** Whether the speaking voice has loaded. */
  readonly speech: SpeechState;
  readonly timeScale: TimeScale;
  /** True while the display is turned 180 degrees. */
  readonly flip: boolean;
  /** The look on the device, as lookKey() writes it. */
  readonly look: string;
  /** What the screen says right now, for the live region. */
  readonly caption: string;
  /** The touches the pet takes right now, as acceptsKey() writes them. */
  readonly accepts: string;
  /** Why the lab cannot start a scene; empty when it can. */
  readonly sceneBlock: SceneBlock;
}

export type SimListener = (snapshot: SimSnapshot) => void;

let snapshot: SimSnapshot = {
  state: PetState.Boot,
  adopted: false,
  name: "",
  stats: { fullness: 0, affection: 0, ego: 0 },
  battery: 0,
  plugged: false,
  mic: 0,
  micOn: false,
  motionOn: false,
  muted: false,
  voice: "speech",
  speech: "idle",
  timeScale: 1,
  flip: false,
  look: "",
  caption: "",
  accepts: "",
  sceneBlock: "nobody",
};

const listeners = new Set<SimListener>();

function sameStats(a: Readonly<PetStats>, b: Readonly<PetStats>): boolean {
  return (
    a.fullness === b.fullness && a.affection === b.affection && a.ego === b.ego
  );
}

function changed(next: SimSnapshot): boolean {
  const keys = Object.keys(next) as (keyof SimSnapshot)[];
  return keys.some((key) =>
    key === "stats"
      ? !sameStats(next.stats, snapshot.stats)
      : next[key] !== snapshot[key],
  );
}

export const simStore = {
  getSnapshot(): SimSnapshot {
    return snapshot;
  },
  /** Calls `fn` after every change; returns the function that stops it. */
  subscribe(fn: SimListener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(patch: Partial<SimSnapshot>): void {
    const next = { ...snapshot, ...patch };
    if (!changed(next)) return;
    snapshot = next;
    for (const fn of listeners) fn(snapshot);
  },
};

// What an activity is, and what an owner does to the device. An activity
// is a row of the table in index.ts: its scripts, and the code its scripts
// cannot say (a tick, a picture of its own). `doing` says whether the
// owner does a deed in this tick: the soup asks it for a breath and the
// state machine for a shake. A touch that leads on is not asked for here:
// `onInput` reads it from the script (`on` in Script) as the event comes
// in. The touch branch waits for `fill`, which counts a deed tick by tick.
// docs/activities.md has where this folder is going.

import type { View } from "../draw/view.ts";
import type { FrameBuffer } from "../fb.ts";
import { MIC_BLOW, SHAKE_START_MS } from "../tuning.ts";
import type {
  Deed,
  Effect,
  HardwareInputEvent,
  PetModel,
  PetStateId,
  PropId,
  Script,
  SensorFrame,
} from "../types.ts";

/** Draws one whole frame of a state. */
export type Draw = (fb: FrameBuffer, m: PetModel, view: View) => void;

/** What an owner playing a state does at one moment of it. */
export interface Play {
  readonly inputs?: readonly HardwareInputEvent[];
  readonly mic?: number;
  readonly shaking?: boolean;
}

/** How to show a state off: for the sheets and the tests. */
export interface Demo {
  /** What the owner does, `tMs` into the state. */
  readonly play?: (tMs: number) => Play;
  /** How long to watch a state that holds until an input. */
  readonly holdMs?: number;
  /** True when there is more to see than one row of a sheet holds. */
  readonly long?: boolean;
}

export interface Activity {
  /** The state it starts in; its other states are reached from there. */
  readonly entry: PetStateId;
  /** Its scripts, from its lines.ts; scripts.ts lists them for SCRIPTS. */
  readonly scripts: Partial<Record<PetStateId, Script>>;
  /** How likely the pet starts it on its own; left out, it never does. */
  readonly gag?: (m: PetModel) => number;
  /** Its item in the device's menu. */
  readonly menu?: {
    readonly label: string;
    readonly icon: Exclude<PropId, "none">;
  };
  /** Its button in the lab. */
  readonly lab?: string;
  /**
   * The captions its tick writes itself, which no script holds: named here,
   * they are checked for fit with every script's (dialogue.test.ts).
   */
  readonly captions?: readonly string[];
  /** Its states that a shake does not interrupt. */
  readonly calm?: readonly PetStateId[];
  /** Set up when one of its states is entered, after the scratch is zeroed. */
  readonly enter?: (m: PetModel, out: Effect[]) => void;
  /**
   * Once per tick in one of its states. Names the state to move to, if
   * any: the state machine enters it, so no rule calls back into it.
   */
  readonly tick?: (
    m: PetModel,
    dtMs: number,
    env: SensorFrame,
    out: Effect[],
  ) => PetStateId | undefined;
  /** The states with a picture of their own; the rest are drawStage's. */
  readonly draw?: Partial<Record<PetStateId, Draw>>;
  readonly demo?: Partial<Record<PetStateId, Demo>>;
}

/**
 * True when the owner does `deed` in this tick: a touch is one of the
 * tick's events, a breath is the microphone over its level, and a shake is
 * one that has lasted. The state machine counts that in `m.shakeMs`, and
 * only in a state that takes a shake: one that is not to be interrupted
 * never sees a shake here.
 */
export function doing(
  m: PetModel,
  deed: Deed,
  inputs: readonly HardwareInputEvent[],
  env: SensorFrame,
): boolean {
  switch (deed) {
    case "blow":
      return env.mic >= MIC_BLOW;
    case "shake":
      return m.shakeMs >= SHAKE_START_MS;
    default:
      return inputs.some((ev) => ev.type === deed);
  }
}

// What an owner does to the device, asked in one place: `doing` says
// whether a deed happens in this tick. The soup asks it for a breath and
// the state machine for a shake. A touch that leads on is not asked for
// here: `onInput` reads it from the script (`on` in Script) as the event
// comes in. The touch branch waits for `fill`, which counts a deed tick by
// tick. docs/activities.md has where this folder is going.

import { MIC_BLOW, SHAKE_START_MS } from "../tuning.ts";
import type {
  Deed,
  HardwareInputEvent,
  PetModel,
  SensorFrame,
} from "../types.ts";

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

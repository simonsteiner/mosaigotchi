// What an owner does to the device, asked in one place. A script names the
// touch that leads on (`on` in Script), the soup asks for a breath, the
// state machine for a shake; all of them ask here whether it happens in
// this tick. docs/activities.md has where this folder is going.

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
 * one that has lasted (the state machine counts it in `m.shakeMs`).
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

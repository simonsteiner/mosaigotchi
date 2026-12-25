// What the renderer remembers between frames and the model does not: the
// particles in the air and a free running clock for idle animation. None of
// it is saved; a fresh view draws the same pet.

import { createParticles, type Particles } from "../particles.ts";
import type { PetStateId } from "../types.ts";

export interface View {
  parts: Particles;
  /** Milliseconds rendered so far: drives breathing, blinking, rolling. */
  t: number;
  /** The state drawn last frame, to clear the particles on a change. */
  last: PetStateId | "";
  /** Where the current scene wants its effects emitted from. */
  ox: number;
  oy: number;
}

export function createView(): View {
  return { parts: createParticles(), t: 0, last: "", ox: 24, oy: 22 };
}

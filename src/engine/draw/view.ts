// What the renderer remembers between frames and the model does not: the
// particles in the air, a free running clock for idle animation, how far
// the sub line's band has risen and what the soup did a frame ago. None of it is saved; a fresh view draws
// the same pet.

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
  /** The row the scene's floor is on: where its rain lands. */
  floor: number;
  /** Rows the band under the pet has risen so far, 0 to BAND_H (hud.ts). */
  band: number;
  /** Rows the caption's band takes from the top of this frame (hud.ts). */
  cap: number;
  /** The soup's heat last frame: falling means somebody is blowing. */
  heat: number;
  /** Milliseconds the soup has been blown on without a break. */
  blowMs: number;
}

export function createView(): View {
  return {
    parts: createParticles(),
    t: 0,
    last: "",
    ox: 40,
    oy: 36,
    floor: 77,
    band: 0,
    cap: 0,
    heat: 1,
    blowMs: 0,
  };
}

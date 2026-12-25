// The renderer's front door: one call draws the whole 48 x 48 frame for the
// model as it stands. Pure drawing into the framebuffer; putting that on a
// screen is the display driver's job (hal/display.ts here).

import { clear, type FrameBuffer } from "../fb.ts";
import {
  clearParticles,
  drawParticles,
  emitFx,
  stepParticles,
} from "../particles.ts";
import { PetState, type PetModel } from "../types.ts";
import {
  drawAdopt,
  drawBoot,
  drawDead,
  drawGone,
  drawLeaving,
  drawMenu,
  drawShake,
  drawSoup,
  drawVisit,
} from "./special.ts";
import { drawStage } from "./stage.ts";
import { createView, type View } from "./view.ts";

export { createView, type View };

const S = PetState;

/** Draws the frame and advances the view's clock and particles by dtMs. */
export function render(
  fb: FrameBuffer,
  m: PetModel,
  view: View,
  dtMs: number,
): void {
  view.t += dtMs;
  if (view.last !== m.state) {
    clearParticles(view.parts);
    view.last = m.state;
  }
  view.ox = 24;
  view.oy = 22;
  clear(fb);
  switch (m.state) {
    case S.Boot:
      drawBoot(fb, m);
      break;
    case S.Adopt:
      drawAdopt(fb, m, view);
      break;
    case S.Menu:
      drawMenu(fb, m);
      break;
    case S.Shake:
      drawShake(fb, m);
      break;
    case S.SoupBlow:
      drawSoup(fb, m, view);
      break;
    case S.Visit:
      drawVisit(fb, m, view);
      break;
    case S.Leaving:
      drawLeaving(fb, m, view);
      break;
    case S.Gone:
      drawGone(fb, m, view);
      break;
    case S.Dead:
      drawDead(fb, m);
      break;
    default:
      drawStage(fb, m, view);
      break;
  }
  emitFx(view.parts, m.stage.fx, dtMs, view.ox, view.oy);
  stepParticles(view.parts, dtMs);
  drawParticles(fb, view.parts);
}

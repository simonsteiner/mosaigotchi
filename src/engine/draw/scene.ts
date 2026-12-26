// The renderer's front door: one call draws the whole 80 x 80 frame for the
// model as it stands. Pure drawing into the framebuffer; putting that on a
// screen is the display driver's job (hal/display.ts here).

import { SCRIPTS } from "../dialogue.ts";
import { clear, type FrameBuffer } from "../fb.ts";
import {
  clearParticles,
  drawParticles,
  emitFx,
  stepParticles,
} from "../particles.ts";
import { PetState, SCREEN, type PetModel } from "../types.ts";
import { stepBand } from "./hud.ts";
import {
  drawDance,
  drawFeed,
  drawShake,
  drawSoup,
  drawStyle,
  drawTrick,
} from "./play.ts";
import {
  drawAdopt,
  drawBoot,
  drawDead,
  drawGone,
  drawMenu,
} from "./special.ts";
import { GROUND, drawStage } from "./stage.ts";
import { createView, type View } from "./view.ts";
import { drawLeaving, drawVisit } from "./visit.ts";

export { createView, type View };

const S = PetState;

/** True while the scene shows its sub line on the band over the feet. */
function wantsBand(m: PetModel): boolean {
  const st = m.stage;
  if (!st.sub || st.big || st.zoom || SCRIPTS[m.state].choice) return false;
  return m.state !== S.Idle && m.state !== S.Leaving && m.state !== S.Visit;
}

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
  stepBand(view, wantsBand(m), dtMs);
  view.ox = SCREEN / 2;
  view.oy = 36;
  view.floor = GROUND;
  view.cap = 0;
  clear(fb);
  switch (m.state) {
    case S.Boot:
      drawBoot(fb, m);
      break;
    case S.Adopt:
      drawAdopt(fb, m, view);
      break;
    case S.Menu:
      drawMenu(fb, m, view);
      break;
    case S.Feed:
      drawFeed(fb, m, view);
      break;
    case S.Style:
      drawStyle(fb, m, view);
      break;
    case S.Dance:
      drawDance(fb, m, view);
      break;
    case S.Trick:
      drawTrick(fb, m, view);
      break;
    case S.Shake:
      drawShake(fb, m, view);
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
  emitFx(view.parts, m.stage.fx, dtMs, view.ox, view.oy, view.floor);
  stepParticles(view.parts, dtMs);
  drawParticles(fb, view.parts, view.cap);
}

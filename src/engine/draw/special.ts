// The scenes the generic stage cannot draw: boot, adoption, the menu, the
// shake, the soup game, the visit, the goodbye and the empty screens.

import { MENU } from "../dialogue.ts";
import {
  blit,
  pset,
  rect,
  textBig,
  textLines,
  textSmall,
  type FrameBuffer,
} from "../fb.ts";
import { EXAMPLES } from "../looks.ts";
import { C } from "../palette.ts";
import { PROPS } from "../props.ts";
import { SCREEN, type ColorIndex, type PetModel } from "../types.ts";
import { drawPet, PET_H, PET_W } from "./pet.ts";
import {
  PET_X,
  PET_Y,
  actor,
  drawBattery,
  drawCaption,
  drawCard,
  drawChoice,
  drawSub,
} from "./stage.ts";
import type { View } from "./view.ts";

export function drawBoot(fb: FrameBuffer, m: PetModel): void {
  drawCard(fb, m.stage.big, m.stage.tone);
  // A palette test strip, as a display shows when it comes up.
  const cols = Math.floor(Math.min(1, m.stateMs / 1000) * SCREEN);
  for (let x = 0; x < cols; x++) {
    rect(fb, x, 44, 1, 3, (Math.floor(x / 3) & 15) as ColorIndex);
  }
}

export function drawAdopt(fb: FrameBuffer, m: PetModel, view: View): void {
  drawCaption(fb, m.stage.caption, m.stage.tone);
  const a = actor(m, view, PET_X, PET_Y - 3);
  drawPet(fb, m.look, a.x, a.y, a.face, "stand", a.o);
  if (m.name) {
    textLines(fb, [m.name], 39, C.White, true);
  } else {
    textSmall(fb, "TYPE A NAME", 1, 41, C.Grey);
    if (view.t % 900 < 450) rect(fb, 45, 41, 1, 5, C.Grey);
  }
}

export function drawMenu(fb: FrameBuffer, m: PetModel): void {
  const item = MENU[m.menu];
  if (!item) return;
  textLines(fb, [item.label], 3, C.Yellow, true);
  const s = PROPS[item.icon];
  const w = s.w * item.scale;
  const h = s.h * item.scale;
  blit(fb, s, Math.round(24 - w / 2), Math.round(27 - h / 2), {
    scale: item.scale,
  });
  textBig(fb, "<", 1, 23, C.Grey);
  textBig(fb, ">", 42, 23, C.Grey);
  const x0 = 24 - (MENU.length * 4 - 2) / 2;
  MENU.forEach((_, i) => {
    rect(fb, x0 + i * 4, 44, 2, 2, i === m.menu ? C.White : C.Slate);
  });
}

export function drawShake(fb: FrameBuffer, m: PetModel): void {
  drawCaption(fb, m.stage.caption, m.stage.tone);
  const rot = Math.floor(m.stateMs / 120) % 4;
  const cx = 24 + Math.sin(m.stateMs / 90) * 9;
  const cy = 28 + Math.cos(m.stateMs / 130) * 4;
  // A quarter turn swaps the box's sides; keep the tumble about its centre.
  const w = rot % 2 === 1 ? PET_H : PET_W;
  const h = rot % 2 === 1 ? PET_W : PET_H;
  drawPet(
    fb,
    m.look,
    Math.round(cx - w / 2),
    Math.round(cy - h / 2),
    "shock",
    "stand",
    {
      rot,
    },
  );
}

export function drawSoup(fb: FrameBuffer, m: PetModel, view: View): void {
  drawCaption(fb, m.stage.caption, m.stage.tone);
  // The microphone edge is on top once the device is turned over.
  blit(fb, PROPS.arrow, 8, 8);
  textLines(fb, ["MIC"], 8, C.Mint, false);
  blit(fb, PROPS.arrow, 35, 8);

  blit(fb, PROPS.bowl, 6, 27, { scale: 3 });
  for (let i = 0; i < 3; i++) {
    if (m.heat <= (2 - i) / 3) continue;
    const bx = 13 + i * 11;
    for (let k = 0; k < 10; k++) {
      const sway = Math.sin(view.t / 150 + k * 0.9 + i) * 1.5;
      const c = k < 3 ? C.Orange : k < 7 ? C.Grey : C.White;
      pset(fb, bx + sway, 25 - k, c);
    }
  }
  const w = Math.round(46 * Math.max(0, m.heat));
  rect(fb, 1, 46, w, 2, m.heat > 0.5 ? C.Red : C.Orange);
}

export function drawVisit(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) {
    drawCard(fb, st.big, st.tone);
    return;
  }
  const talking = m.stateMs >= 1800;
  const hop = Math.floor(view.t / 250) % 2 === 1 ? 1 : 0;
  drawCaption(fb, st.caption, talking && st.who === 1 ? C.Mint : st.tone);

  const a = actor(m, view, 4, PET_Y);
  const petTalks = talking && st.who === 0;
  drawPet(fb, m.look, a.x, a.y - (petTalks ? hop : 0), a.face, "stand", a.o);

  const arrive = Math.min(1, m.stateMs / 1500);
  const vx = Math.round(SCREEN - (SCREEN - 26) * arrive);
  const guest = EXAMPLES[m.visitor]?.look ?? m.look;
  const guestTalks = talking && st.who === 1;
  drawPet(
    fb,
    guest,
    vx,
    PET_Y - (guestTalks ? hop : 0),
    guestTalks ? "happy" : "neutral",
    arrive < 1 ? "walk" : "stand",
    { flipX: true, step: Math.floor(view.t / 200) % 2 === 1 },
  );
}

export function drawLeaving(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) {
    drawCard(fb, st.big, st.tone);
    return;
  }
  drawCaption(fb, st.caption, st.tone);
  drawSub(fb, st.sub);
  const walked = Math.min(1, Math.max(0, (m.stateMs - 2500) / 4000));
  const x = Math.round(PET_X + walked * 44);
  const moving = walked > 0;
  drawPet(fb, m.look, x, PET_Y, st.face, moving ? "walk" : "stand", {
    step: moving && Math.floor(view.t / 200) % 2 === 1,
    bob: !moving && Math.floor(view.t / 600) % 2 === 1,
  });
  // Pulled along behind, so it leaves the screen last.
  blit(fb, PROPS.suitcase, x - 8, PET_Y + PET_H - PROPS.suitcase.h);
}

export function drawGone(fb: FrameBuffer, m: PetModel, view: View): void {
  drawCaption(fb, m.stage.caption, m.stage.tone);
  const x = Math.round(((view.t / 45) % 64) - 8);
  blit(fb, PROPS.tumbleweed, x, 24, { rot: Math.floor(view.t / 220) % 4 });
  for (let gx = 1; gx < SCREEN; gx += 2) pset(fb, gx, 32, C.Slate);
  drawChoice(fb, m);
}

export function drawDead(fb: FrameBuffer, m: PetModel): void {
  // The screen is off; the outline is the charge-me blink of a dead device.
  if (m.stateMs % 2000 < 300) drawBattery(fb, 19, 21, C.Red, 0);
}

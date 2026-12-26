// The two scenes with somebody coming or going. A visit shows both pets
// at half size, so both fit on the screen whole, hair and wheels included,
// and what they say goes in speech bubbles. The goodbye is the pet walking
// off the right edge with its suitcase rolling behind.

import { EMOTES } from "../emotes.ts";
import { blit, blitImg, pset, type FrameBuffer } from "../fb.ts";
import { wrap } from "../font.ts";
import { bounds, half, setPx, sticker, type Box, type Img } from "../img.ts";
import { EXAMPLES } from "../looks.ts";
import { C, paintOf } from "../palette.ts";
import { PROPS } from "../props.ts";
import { REACTION_MS } from "../tuning.ts";
import {
  PX,
  SCREEN,
  type ColorIndex,
  type FaceId,
  type Look,
  type PetModel,
  type PoseId,
} from "../types.ts";
import { cardAge, drawCard } from "./card.ts";
import { LINE_STEP, captionBand, drawBubble, drawCaption } from "./hud.ts";
import { LAYER_H, LAYER_W, drawPet, petSticker, sameLook } from "./pet.ts";
import { drawProp } from "./prop.ts";
import { PET_CX, drawShadow, groundOf } from "./stage.ts";
import type { View } from "./view.ts";

/** Characters per line inside a speech bubble. */
const BUBBLE_COLS = 9;

const SHUT: readonly FaceId[] = ["blink", "sleepy"];
const GLAD: readonly FaceId[] = ["happy", "love", "chewA", "chewB"];
const WIDE: readonly FaceId[] = ["shock", "dizzy"];
const LOW: readonly FaceId[] = ["sad", "cry", "down"];

/**
 * A face for a half size head, drawn fresh: a face made for 38 pixels
 * does not survive being halved. (hx, hy) is the middle of the face,
 * (mx, my) the mouth; `line` is the look's feature colour.
 */
function miniFace(
  img: Img,
  face: FaceId,
  hx: number,
  hy: number,
  mx: number,
  my: number,
  line: number,
  specs: number,
): void {
  if (specs !== PX.Clear) {
    // Glasses, drawn fresh as well: a ring around each eye and a bridge.
    const wide = [...GLAD, ...SHUT, ...WIDE].includes(face) ? 1 : 0;
    for (const ex of [hx - 5, hx + 2]) {
      for (let i = 0; i < 2 + wide; i++) {
        setPx(img, ex + i, hy - 2, specs);
        setPx(img, ex + i, hy + 2, specs);
      }
      for (let j = -1; j <= 1; j++) {
        setPx(img, ex - 1, hy + j, specs);
        setPx(img, ex + 2 + wide, hy + j, specs);
      }
    }
    for (let x = hx - 2 + wide; x <= hx; x++) setPx(img, x, hy - 1, specs);
  }
  for (const ex of [hx - 5, hx + 2]) {
    if (GLAD.includes(face)) {
      setPx(img, ex, hy, C.Off);
      setPx(img, ex + 1, hy - 1, C.Off);
      setPx(img, ex + 2, hy, C.Off);
    } else if (SHUT.includes(face)) {
      for (let i = 0; i < 3; i++) setPx(img, ex + i, hy, C.Off);
    } else if (WIDE.includes(face)) {
      for (let k = 0; k < 9; k++) {
        setPx(img, ex + (k % 3), hy - 1 + Math.floor(k / 3), C.White);
      }
      setPx(img, ex + 1, hy, C.Off);
    } else {
      for (let k = 0; k < 6; k++) {
        setPx(img, ex + (k % 2), hy - 1 + Math.floor(k / 2), C.Off);
      }
      setPx(img, ex, hy - 1, C.White);
      if (face === "cry") setPx(img, ex, hy + 2, C.Sky);
    }
  }
  if (GLAD.includes(face)) {
    for (let i = -1; i <= 1; i++) setPx(img, mx + i, my, C.Off);
    setPx(img, mx, my + 1, C.Pink);
  } else if (WIDE.includes(face)) {
    for (let k = 0; k < 4; k++) setPx(img, mx - (k % 2), my + (k >> 1), C.Off);
  } else {
    const bend = LOW.includes(face) ? -1 : 1;
    setPx(img, mx - 1, my, line);
    setPx(img, mx, my + bend, line);
    setPx(img, mx + 1, my, line);
  }
}

/** One half size figure and what it was made from. */
interface Mini {
  readonly data: Uint8Array;
  img: Img | null;
  box: Box;
  axis: number;
  look: Look | null;
  face: FaceId;
  pose: PoseId;
  frame: number;
  used: number;
}

const mini = (): Mini => ({
  data: new Uint8Array(Math.ceil(LAYER_W / 2) * Math.ceil(LAYER_H / 2)),
  img: null,
  box: { x0: 0, y0: 0, x1: 0, y1: 0 },
  axis: 0,
  look: null,
  face: "neutral",
  pose: "stand",
  frame: 0,
  used: 0,
});

/** Two figures, host and guest: allocated once, remade only on a change. */
const MINIS: readonly Mini[] = [mini(), mini()];
let miniClock = 0;

function miniOf(look: Look, face: FaceId, pose: PoseId, frame: 0 | 1): Mini {
  miniClock++;
  let old = MINIS[0]!;
  for (const it of MINIS) {
    if (
      it.img &&
      it.look &&
      it.face === face &&
      it.pose === pose &&
      it.frame === frame &&
      sameLook(it.look, look)
    ) {
      it.used = miniClock;
      return it;
    }
    if (it.used < old.used) old = it;
  }
  // Halved glasses are crumbs, so the figure is drawn without them.
  const specs = look.glasses !== "none";
  const bare = specs ? { ...look, glasses: "none" as const } : look;
  const pet = petSticker(bare, null, pose, { edge: false, frame });
  const img = half(pet.img, old.data);
  const paint = paintOf(look);
  const h = (v: number): number => Math.floor(v / 2);
  miniFace(
    img,
    face,
    h(pet.head.x),
    h(pet.head.y),
    h(pet.mouth.x),
    h(pet.mouth.y),
    paint.line,
    specs ? (paint.ramps[5]?.[1] ?? C.Silver) : PX.Clear,
  );
  sticker(img, paint.edge);
  old.img = img;
  old.box = bounds(img);
  old.axis = h(pet.axis);
  old.look = { ...look };
  old.face = face;
  old.pose = pose;
  old.frame = frame;
  old.used = miniClock;
  return old;
}

/**
 * Draws a pet at half size, its centre line on column cx and its lowest
 * pixel on row `ground`; with `tint`, as a shape of that one colour.
 * Returns the row of its topmost pixel.
 */
export function drawMini(
  fb: FrameBuffer,
  look: Look,
  cx: number,
  ground: number,
  face: FaceId,
  pose: PoseId,
  frame: 0 | 1,
  flipX: boolean,
  tint?: ColorIndex,
): number {
  const it = miniOf(look, face, pose, frame);
  const img = it.img;
  if (!img) return ground;
  const x = Math.round(cx) - (flipX ? img.w - 1 - it.axis : it.axis);
  const y = Math.round(ground) - it.box.y1;
  blitImg(fb, img, x, y, { flipX, tint });
  return y + it.box.y0;
}

/** Where the two stand, and the row they stand on. */
const HOST_X = 21;
const GUEST_X = 59;
const FLOOR = 72;
/** The guest is in by this many ms; the talking starts a little later. */
const ARRIVE_MS = 1500;
const TALK_MS = 1800;

export function drawVisit(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) {
    drawCard(fb, st.big, st.tone, cardAge(m));
    return;
  }
  const talking = m.stateMs >= TALK_MS;
  const hop = Math.floor(view.t / 250) % 2 === 1 ? 1 : 0;
  const step: 0 | 1 = Math.floor(view.t / 200) % 2 === 1 ? 1 : 0;
  for (let gx = 2; gx < SCREEN - 1; gx += 3) pset(fb, gx, FLOOR + 3, C.Slate);

  const hostTalks = talking && st.who === 0;
  const guestTalks = talking && st.who === 1;
  drawShadow(fb, HOST_X, FLOOR, 10);
  const hostFace: FaceId = hostTalks ? "happy" : st.face;
  const hostY = FLOOR - (hostTalks ? hop : 0);
  const hostTop = drawMini(
    fb,
    m.look,
    HOST_X,
    hostY,
    hostFace,
    "stand",
    0,
    false,
  );

  const arrive = Math.min(1, m.stateMs / ARRIVE_MS);
  const gx = Math.round(SCREEN + 18 - (SCREEN + 18 - GUEST_X) * arrive);
  const guest = EXAMPLES[m.visitor]?.look ?? m.look;
  drawShadow(fb, gx, FLOOR, 10);
  const guestTop = drawMini(
    fb,
    guest,
    gx,
    FLOOR - (guestTalks ? hop : 0),
    guestTalks ? "happy" : "neutral",
    arrive < 1 ? "walk" : "stand",
    step,
    true,
  );
  view.ox = SCREEN / 2;
  view.oy = 44;

  if (!talking) {
    // The doorbell: it swings while the guest walks in.
    drawProp(fb, PROPS.bell, 33, 14, { flipX: step === 1 });
    drawCaption(fb, m, view);
    return;
  }
  const lines = wrap(st.caption, BUBBLE_COLS);
  const who = guestTalks ? GUEST_X : HOST_X;
  const top = Math.min(guestTalks ? guestTop : hostTop, FLOOR - 30);
  const h = lines.length * LINE_STEP + 4;
  drawBubble(fb, lines, who, Math.max(2, top - h - 5), who);
}

/**
 * The walk starts this long into the goodbye, once the reaction card the
 * scene opens on is down, and takes this long.
 */
const WALK_AT_MS = REACTION_MS + 2500;
const WALK_MS = 4000;

export function drawLeaving(fb: FrameBuffer, m: PetModel, view: View): void {
  const st = m.stage;
  if (st.big) {
    drawCard(fb, st.big, st.tone, cardAge(m));
    return;
  }
  const ground = groundOf(m.look);
  const walked = Math.min(1, Math.max(0, (m.stateMs - WALK_AT_MS) / WALK_MS));
  // A wheelchair starts a little to the right: the case fits beside it.
  const seated = m.look.mobility === "wheelchair";
  const x = Math.round(PET_CX + (seated ? 10 : 0) + walked * 86);
  const moving = walked > 0;
  const step: 0 | 1 = moving && Math.floor(view.t / 200) % 2 === 1 ? 1 : 0;
  drawShadow(fb, x, ground);
  const at = drawPet(
    fb,
    m.look,
    x,
    ground,
    st.face,
    moving ? "walk" : "stand",
    {
      frame: step,
      bob: !moving && Math.floor(view.t / 600) % 2 === 1,
    },
  );
  // Pulled along behind, clear of legs or wheels, so it leaves last. It
  // stands on the visible floor even when the pet's feet are below it.
  const bag = PROPS.suitcase;
  const bagX = seated ? at.left - bag.w - 1 : x - 38;
  const floor = Math.min(ground, SCREEN - 2);
  view.floor = floor;
  drawShadow(fb, bagX + 9, floor, 9);
  if (moving && step === 1) blit(fb, EMOTES.puff, bagX - 8, floor - 4);
  drawProp(fb, bag, bagX, floor - bag.h - (moving ? step : 0));
  view.ox = at.headX;
  view.oy = at.headY;
  if (!st.sub) {
    drawCaption(fb, m, view);
    return;
  }
  // What it says goes in a bubble that walks along, on the caption's band:
  // no head reaches up there.
  captionBand(fb, view, 2);
  if (x < SCREEN + 6) drawBubble(fb, [st.sub], x, 1, at.headX);
}

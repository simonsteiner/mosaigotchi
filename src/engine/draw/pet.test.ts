// The pet API: every look, face and pose composes into a sticker that
// fits its layer, stands where it is told to, and reports where its head,
// mouth and hand are.

import assert from "node:assert/strict";
import { test } from "node:test";

import { createFb } from "../fb.ts";
import { bounds, colourOf, createImg, drawSprite } from "../img.ts";
import { EXAMPLES, randomLook } from "../looks.ts";
import {
  COLORS,
  DARKER,
  EDGE,
  HAIR_COLORS,
  PALE,
  paintOf,
} from "../palette.ts";
import { LEGEND, sprite } from "../sprite.ts";
import { PX, SCREEN, type FaceId, type Look, type PoseId } from "../types.ts";
import { BUST_H, drawBust, drawZoom } from "./closeup.ts";
import { LAYER_H, LAYER_W, drawPet, petImage, petSticker } from "./pet.ts";

const FACES: readonly FaceId[] = [
  "neutral",
  "blink",
  "happy",
  "sad",
  "cry",
  "dizzy",
  "love",
  "shock",
  "smug",
  "sleepy",
  "chewA",
  "chewB",
  "down",
];
const POSES: readonly PoseId[] = [
  "stand",
  "cheer",
  "walk",
  "hold",
  "lie",
  "dance",
];
const FIRST = EXAMPLES[0]!.look;

/** Rows and columns of the frame that hold a lit pixel. */
function lit(fb: Uint8Array): {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
} {
  const box = { x0: SCREEN, x1: -1, y0: SCREEN, y1: -1 };
  fb.forEach((c, i) => {
    if (c === 0) return;
    box.x0 = Math.min(box.x0, i % SCREEN);
    box.x1 = Math.max(box.x1, i % SCREEN);
    box.y0 = Math.min(box.y0, Math.floor(i / SCREEN));
    box.y1 = Math.max(box.y1, Math.floor(i / SCREEN));
  });
  return box;
}

/** The sticker must not touch the layer's border: the edge needs the room. */
function assertFits(look: Look, face: FaceId, pose: PoseId, frame: 0 | 1) {
  const pet = petImage(look, face, pose, { frame });
  const box = bounds(pet.img);
  const where = `${JSON.stringify(look)} ${face} ${pose} ${frame}`;
  assert.ok(box.x1 >= box.x0, `nothing drawn: ${where}`);
  assert.ok(box.x0 > 0 && box.y0 > 0, `cut off: ${where}`);
  assert.ok(
    box.x1 < pet.img.w - 1 && box.y1 < pet.img.h - 1,
    `cut off: ${where}`,
  );
  assert.equal(pet.foot, box.y1);
  for (const c of pet.img.data) assert.ok(c < 32 || c === PX.Clear, where);
}

test("the legend gives every palette colour and code one character", () => {
  const codes = Object.values(LEGEND);
  assert.equal(new Set(codes).size, codes.length, "two characters, one code");
  for (let c = 0; c < 32; c++) assert.ok(codes.includes(c), `colour ${c}`);
  for (let c: number = PX.Skin; c <= PX.Shade; c++) {
    assert.ok(codes.includes(c), `code ${c}`);
  }
  assert.equal(LEGEND["."], PX.Clear);
});

test("slot, line, blush and iris pixels take the look's colours", () => {
  const paint = paintOf(FIRST);
  const img = createImg(9, 1);
  drawSprite(img, sprite("SszHhj#*@"), 0, 0, paint);
  assert.deepEqual(
    [...img.data],
    [
      ...paint.ramps[0]!,
      ...paint.ramps[1]!,
      paint.line,
      paint.blush,
      paint.iris,
    ],
  );
});

test("the sticker edge is a pale tint of the look, never white", () => {
  assert.notEqual(EDGE, 1);
  assert.equal(PALE.length, 32);
  PALE.forEach((c) => assert.notEqual(c, 1));
  for (const top of Object.keys(COLORS)) {
    const paint = paintOf({ ...FIRST, top: top as Look["top"] });
    assert.equal(paint.edge, PALE[paint.ramps[2]![1]], top);
  }
  for (const hair of Object.keys(HAIR_COLORS)) {
    const cat = { ...FIRST, species: "cat" as const };
    const paint = paintOf({ ...cat, hair: hair as Look["hair"] });
    assert.equal(paint.edge, PALE[paint.ramps[0]![1]], hair);
    assert.notEqual(paint.edge, 1, hair);
  }
});

test("a shade pixel darkens what is under it and nothing else", () => {
  assert.equal(DARKER.length, 32);
  DARKER.forEach((c, i) => assert.ok(c >= 0 && c < 32, `colour ${i}`));
  const img = createImg(3, 1);
  drawSprite(img, sprite("s.s"), 0, 0, paintOf(FIRST));
  const before = [...img.data];
  drawSprite(img, sprite("%%."), 0, 0);
  assert.deepEqual([...img.data], [DARKER[before[0]!], PX.Clear, before[2]]);
  assert.equal(colourOf(PX.Shade, undefined, PX.Clear), -1);
});

test("every example pet draws in every face, pose and frame", () => {
  for (const ex of EXAMPLES) {
    for (const face of FACES) assertFits(ex.look, face, "stand", 0);
    for (const pose of POSES) {
      assertFits(ex.look, "neutral", pose, 0);
      assertFits(ex.look, "neutral", pose, 1);
    }
  }
});

test("any random look draws, standing and lying", () => {
  for (let seed = 0; seed < 300; seed++) {
    const look = randomLook(seed);
    assertFits(look, "happy", "cheer", 0);
    assertFits(look, "neutral", "hold", 0);
    assertFits(look, "sad", "lie", 0);
  }
});

test("the layer is big enough to turn over", () => {
  assert.ok(LAYER_W >= SCREEN && LAYER_H >= SCREEN);
  const up = petImage(FIRST, "neutral", "stand");
  const down = petImage(FIRST, "neutral", "lie");
  assert.equal(down.img.w, up.img.h);
  assert.equal(down.img.h, up.img.w);
});

test("drawPet stands the pet on the ground row, about its centre line", () => {
  for (const ex of EXAMPLES) {
    const fb = createFb();
    const at = drawPet(fb, ex.look, 40, 70, "neutral", "stand");
    const box = lit(fb);
    assert.equal(box.y1, 70, ex.id);
    assert.ok(box.x0 >= 0 && box.x1 < SCREEN, ex.id);
    assert.equal(at.headX, 40, ex.id);
    assert.equal(at.mouthX, 40, ex.id);
    assert.ok(at.headY < at.mouthY && at.mouthY < 70, ex.id);
    assert.ok(at.handX > 40 && at.handY > at.headY, ex.id);
  }
});

test("a flipped pet mirrors about the same line, hand and all", () => {
  const a = createFb();
  const b = createFb();
  const look = EXAMPLES[1]!.look;
  const at = drawPet(a, look, 40, 72, "happy", "hold");
  const flipped = drawPet(b, look, 40, 72, "happy", "hold", { flipX: true });
  assert.equal(flipped.handX, 80 - at.handX);
  assert.equal(flipped.handY, at.handY);
  for (let y = 0; y < SCREEN; y++) {
    for (let x = 1; x < SCREEN; x++) {
      assert.equal(b[y * SCREEN + x], a[y * SCREEN + (80 - x)], `${x},${y}`);
    }
  }
});

test("bob, frame and tint change the picture", () => {
  const plain = createFb();
  const up = drawPet(plain, FIRST, 40, 70, "neutral", "stand");
  const bob = createFb();
  const at = drawPet(bob, FIRST, 40, 70, "neutral", "stand", { bob: true });
  assert.notDeepEqual(bob, plain);
  assert.equal(lit(bob).y1, 70, "the feet stay on the ground");
  // A breath out: the head, and the mouth on it, sit one row lower.
  assert.equal(at.mouthY, up.mouthY + 1);
  assert.equal(at.headY, up.headY + 1);
  assert.equal(at.mouthX, up.mouthX);
  assert.equal(lit(bob).y0, lit(plain).y0 + 1);

  const tint = createFb();
  drawPet(tint, FIRST, 40, 70, "neutral", "stand", { tint: 18 });
  assert.ok(tint.every((c) => c === 0 || c === 18));

  for (const pose of ["walk", "dance"] as const) {
    const f0 = createFb();
    const f1 = createFb();
    drawPet(f0, FIRST, 40, 70, "neutral", pose, { frame: 0 });
    drawPet(f1, FIRST, 40, 70, "neutral", pose, { frame: 1 });
    assert.notDeepEqual(f0, f1, pose);
  }
});

test("the bust is cut off straight and the zoom fills the screen", () => {
  for (const ex of EXAMPLES) {
    const bust = createFb();
    drawBust(bust, ex.look, "happy", 40, 20);
    const box = lit(bust);
    assert.equal(box.y1, 20 + BUST_H - 1, ex.id);
    assert.ok(box.y0 <= 20, ex.id);

    for (const face of ["sad", "happy"] as const) {
      const zoom = createFb();
      drawZoom(zoom, ex.look, face);
      const filled = zoom.filter((c) => c !== 0).length;
      assert.ok(filled > (SCREEN * SCREEN) / 2, `${ex.id} ${face}`);
    }
  }
});

test("the sticker is composed once per picture and kept for two", () => {
  const other = EXAMPLES[1]!.look;
  const a = petSticker(FIRST, "happy", "stand");
  const fresh = petImage(FIRST, "happy", "stand");
  assert.deepEqual(a.img.data, fresh.img.data);
  assert.deepEqual(a.box, fresh.box);
  const kept = a.img.data.slice();
  // The same picture asked for again is the same object: nothing redone.
  assert.equal(petSticker({ ...FIRST }, "happy", "stand"), a);
  assert.equal(petSticker(FIRST, "happy", "stand", { frame: 0 }), a);
  // A second pet (a visitor) does not push the first one out.
  const b = petSticker(other, "happy", "stand");
  assert.notEqual(b, a);
  assert.equal(petSticker(FIRST, "happy", "stand"), a);
  assert.equal(petSticker(other, "happy", "stand"), b);
  assert.deepEqual(a.img.data, kept);
  // Everything that changes the picture is part of the key.
  const changes: [string, () => Uint8Array][] = [
    ["face", () => petSticker(FIRST, "sad", "stand").img.data],
    ["pose", () => petSticker(FIRST, "happy", "cheer").img.data],
    ["frame", () => petSticker(FIRST, "happy", "walk", { frame: 1 }).img.data],
    ["bob", () => petSticker(FIRST, "happy", "stand", { bob: true }).img.data],
    [
      "edge",
      () => petSticker(FIRST, "happy", "stand", { edge: false }).img.data,
    ],
    [
      "top",
      () => petSticker({ ...FIRST, top: "red" }, "happy", "stand").img.data,
    ],
  ];
  for (const [what, draw] of changes) {
    const data = draw().slice();
    assert.notDeepEqual(data, kept, what);
    assert.deepEqual(petSticker(FIRST, "happy", "stand").img.data, kept, what);
  }
  const walk0 = petSticker(FIRST, "happy", "walk", {
    frame: 0,
  }).img.data.slice();
  const walk1 = petSticker(FIRST, "happy", "walk", {
    frame: 1,
  }).img.data.slice();
  assert.notDeepEqual(walk0, walk1);
});

test("a frame of an unchanged scene allocates no picture", () => {
  // The device never allocates while drawing: count the typed arrays made
  // while the same pet is drawn again and again.
  drawPet(createFb(), FIRST, 40, 70, "neutral", "stand");
  drawZoom(createFb(), FIRST, "neutral");
  const fb = createFb();
  const Real = globalThis.Uint8Array;
  let made = 0;
  const Counting = new Proxy(Real, {
    construct(target, args) {
      made++;
      return Reflect.construct(target, args) as object;
    },
  });
  globalThis.Uint8Array = Counting;
  try {
    void new Uint8Array(1);
    assert.equal(made, 1, "the count sees an allocation");
    made = 0;
    for (let i = 0; i < 5; i++) {
      drawPet(fb, FIRST, 40, 70, "neutral", "stand");
      drawPet(fb, FIRST, 40, 70, "neutral", "stand", { bob: true });
      drawZoom(fb, FIRST, "neutral");
    }
  } finally {
    globalThis.Uint8Array = Real;
  }
  // Two sticker slots: the two breaths of one pet both stay composed.
  assert.equal(made, 0);
});

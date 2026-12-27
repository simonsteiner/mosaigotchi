// The colours a look resolves to: hair that stays apart from the skin
// under it, coats and leaves a face reads on, a name that reads on the
// black screen.

import assert from "node:assert/strict";
import { test } from "node:test";

import { nameTone } from "./draw/hud.ts";
import { EXAMPLES, PLAIN_LOOK } from "./looks.ts";
import {
  C,
  COLORS,
  DARKER,
  HAIR_COLORS,
  PALE,
  PALETTE,
  SKIN,
  hairOn,
  paintOf,
  rgbOf,
  tuftOf,
} from "./palette.ts";
import { SLOTS, type Look } from "./types.ts";

const SKINS = Object.keys(SKIN) as (keyof typeof SKIN)[];
const HAIRS = Object.keys(HAIR_COLORS) as (keyof typeof HAIR_COLORS)[];
const CLOTHS = Object.keys(COLORS) as (keyof typeof COLORS)[];

const luma = (c: number): number => {
  const [r, g, b] = rgbOf(c);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};
const onChain = (c: number): boolean => c >= C.Skin0 && c <= C.Skin7;
const has = (ramp: readonly number[], c: number): boolean => ramp.includes(c);

test("the tables that map one colour to another cover the palette", () => {
  assert.equal(DARKER.length, PALETTE.length);
  assert.equal(PALE.length, PALETTE.length);
  for (const c of [...DARKER, ...PALE]) assert.ok(c >= 0 && c < PALETTE.length);
});

test("hair never takes a colour of the skin it grows on", () => {
  for (const skin of SKINS) {
    for (const hair of HAIRS) {
      const where = `${hair} on ${skin}`;
      const ramps = paintOf({ ...PLAIN_LOOK, skin, hair }).ramps;
      const [tone, drawn] = [ramps[0]!, ramps[1]!];
      assert.deepEqual(drawn, hairOn(HAIR_COLORS[hair], SKIN[skin].ramp));
      assert.ok(!has(tone, drawn[1]), `${where}: fill ${drawn[1]}`);
      if (onChain(drawn[1])) {
        // Two browns side by side need two steps of the chain between them.
        assert.ok(Math.abs(drawn[1] - tone[1]) >= 2, where);
      }
      // The shade band is darker than the fill, so hair keeps its form.
      assert.ok(luma(drawn[2]) <= luma(drawn[1]), where);
    }
  }
});

test("a hair colour that is clear of the skin is left as picked", () => {
  for (const skin of SKINS) {
    for (const hair of HAIRS) {
      if (hair === "brown" || hair === "darkbrown") continue;
      const drawn = hairOn(HAIR_COLORS[hair], SKIN[skin].ramp);
      assert.deepEqual(drawn, HAIR_COLORS[hair], `${hair} on ${skin}`);
    }
  }
  assert.deepEqual(hairOn(HAIR_COLORS.brown, SKIN.s1.ramp), HAIR_COLORS.brown);
  assert.deepEqual(
    hairOn(HAIR_COLORS.darkbrown, SKIN.s2.ramp),
    HAIR_COLORS.darkbrown,
  );
});

test("every hair colour stays a colour of its own on every tone", () => {
  for (const skin of SKINS) {
    const fills = HAIRS.map((h) => hairOn(HAIR_COLORS[h], SKIN[skin].ramp)[1]);
    // Red hair and the ginger's shade share a palette entry by design;
    // the fills are what tells two heads apart.
    assert.equal(new Set(fills).size, HAIRS.length, `${skin}: ${fills}`);
    const brown = hairOn(HAIR_COLORS.brown, SKIN[skin].ramp);
    const dark = hairOn(HAIR_COLORS.darkbrown, SKIN[skin].ramp);
    assert.notEqual(brown[1], dark[1], skin);
    assert.ok(luma(brown[1]) > luma(dark[1]), `${skin}: brown is the lighter`);
  }
});

test("a face reads on every coat and every leaf", () => {
  for (const species of ["cat", "plant"] as const) {
    for (const hair of HAIRS) {
      const where = `${species} ${hair}`;
      const p = paintOf({ ...PLAIN_LOOK, species, hair });
      const coat = p.ramps[0]!;
      // The eyes and mouth are ink: the coat is never ink or night.
      assert.equal(p.line, C.Off, where);
      assert.ok(coat[1] !== C.Off && coat[1] !== C.Night, where);
      assert.ok(luma(coat[1]) >= 60, `${where}: fill ${coat[1]}`);
      // The cheeks sit on the fill.
      assert.notEqual(p.blush, coat[1], `${where}: blush ${p.blush}`);
      assert.notEqual(p.patch, coat[1], where);
      assert.equal(p.edge, PALE[coat[1]], where);
      if (species === "cat") {
        // Hair on fur is the coat a step darker.
        assert.deepEqual(p.ramps[1], tuftOf(coat), where);
        assert.notEqual(p.ramps[1]![1], coat[1], where);
      } else {
        // No leaf is a skin tone: a brown head in a pot reads as a person's.
        assert.ok(!onChain(coat[1]), `${where}: fill ${coat[1]}`);
        assert.deepEqual(p.ramps[1], coat, where);
      }
    }
  }
});

test("the picked skin tone is a colour of its own on every species", () => {
  for (const species of ["human", "cat", "plant"] as const) {
    for (const skin of SKINS) {
      const ramps = paintOf({ ...PLAIN_LOOK, species, skin }).ramps;
      assert.deepEqual(ramps[SLOTS.indexOf("tone")], SKIN[skin].ramp);
    }
  }
});

test("a human's features read on its tone", () => {
  for (const skin of SKINS) {
    const p = paintOf({ ...PLAIN_LOOK, skin });
    const tone = p.ramps[0]!;
    assert.deepEqual(tone, SKIN[skin].ramp);
    assert.ok(!has(tone, p.line), skin);
    assert.ok(!has(tone, p.blush), skin);
    assert.ok(luma(p.line) < luma(tone[2]), `${skin}: the line is darker`);
    assert.ok(p.patch < tone[0] || p.patch === C.Skin0, `${skin}: patch`);
    assert.notEqual(p.patch, tone[1], skin);
  }
});

test("an unknown id falls back to a colour, never to nothing", () => {
  const odd = paintOf({
    species: "human",
    skin: "s9",
    hair: "teal",
    top: "tartan",
    legs: "",
    accent: "toString",
    gear: "constructor",
    iris: "x",
  });
  assert.equal(odd.ramps.length, SLOTS.length);
  for (const ramp of odd.ramps) {
    assert.equal(ramp.length, 3);
    for (const c of ramp) assert.ok(c >= 0 && c < PALETTE.length);
  }
  assert.ok(odd.iris > 0 && odd.iris < PALETTE.length);
});

/** The dimmest a name may be: the mid grey of the palette's own text. */
const READABLE = 115;

test("a name reads on the black screen in every top and every leaf", () => {
  const looks: Look[] = [];
  for (const top of CLOTHS) {
    for (const species of ["human", "cat"] as const) {
      looks.push({ ...PLAIN_LOOK, species, top });
    }
  }
  for (const hair of HAIRS) {
    looks.push({ ...PLAIN_LOOK, species: "plant", hair });
  }
  for (const ex of EXAMPLES) looks.push(ex.look);
  for (const look of looks) {
    const tone = nameTone(look);
    const where = `${look.species} ${look.top} ${look.hair}: ${tone}`;
    assert.ok(tone > 0 && tone < PALETTE.length, where);
    assert.ok(luma(tone) >= READABLE, `${where} luma ${luma(tone)}`);
  }
});

test("a name keeps the colour of a top that is bright enough", () => {
  const kept: (keyof typeof COLORS)[] = [];
  for (const top of CLOTHS) {
    const tone = nameTone({ ...PLAIN_LOOK, top });
    const fill = COLORS[top][1];
    if (tone === fill) kept.push(top);
    else assert.equal(tone, PALE[fill], top);
  }
  for (const top of ["yellow", "orange", "mint", "pink"] as const) {
    assert.ok(kept.includes(top), top);
  }
  assert.ok(!kept.includes("charcoal"));
  // A plant is named in its leaves, whatever it wears.
  const fern = { ...PLAIN_LOOK, species: "plant", hair: "green" } as Look;
  assert.equal(
    nameTone({ ...fern, top: "charcoal" }),
    nameTone({ ...fern, top: "red" }),
  );
});

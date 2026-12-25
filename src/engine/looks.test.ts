// A look is plain data picked from the two parts registries: every field
// has options, every example and every random look is made of them, and
// whatever a save or a form hands in comes out as a look the parts can draw.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_LOOK,
  EXAMPLES,
  LOOK_FIELDS,
  NAME_MAX,
  PLAIN_LOOK,
  cleanLook,
  fallbackOf,
  randomLook,
} from "./looks.ts";
import { COLORS, HAIR_COLORS, IRIS, SKIN } from "./palette.ts";
import { BODY_FIELDS } from "./parts/bodies.ts";
import { HEAD_FIELDS } from "./parts/heads.ts";
import { OUTFITS } from "./tuning.ts";
import type { Look } from "./types.ts";

function isValid(look: Look): boolean {
  return LOOK_FIELDS.every((f) => f.options.some((o) => o.id === look[f.key]));
}

test("every field of a look is in the form, once, with options", () => {
  const keys = LOOK_FIELDS.map((f) => f.key);
  assert.deepEqual([...keys].sort(), Object.keys(DEFAULT_LOOK).sort());
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(LOOK_FIELDS.length, HEAD_FIELDS.length + BODY_FIELDS.length);
  for (const f of LOOK_FIELDS) {
    assert.ok(f.label.length > 0, f.key);
    assert.ok(f.options.length > 0, f.key);
    const ids = f.options.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, f.key);
    for (const o of f.options) {
      assert.match(o.id, /^[a-z][a-z0-9]*$/, `${f.key}: ${o.id}`);
      assert.ok(o.label.length > 0, `${f.key}: ${o.id}`);
      if (f.kind === "swatch") {
        assert.ok(
          Number.isInteger(o.swatch) && o.swatch! >= 0 && o.swatch! < 32,
          `${f.key}: ${o.id} has no swatch`,
        );
      }
    }
  }
});

test("the colour fields offer the palette's tables", () => {
  const ids = (key: keyof Look): string[] =>
    LOOK_FIELDS.find((f) => f.key === key)!.options.map((o) => o.id);
  assert.deepEqual(ids("skin"), Object.keys(SKIN));
  assert.deepEqual(ids("hair"), Object.keys(HAIR_COLORS));
  assert.deepEqual(ids("iris"), Object.keys(IRIS));
  for (const key of ["top", "legs", "accent", "gear"] as const) {
    assert.deepEqual(ids(key), Object.keys(COLORS), key);
  }
  assert.deepEqual(ids("species"), ["human", "cat", "plant"]);
  assert.deepEqual(ids("mobility"), ["none", "wheelchair", "prosthesis"]);
  for (const id of OUTFITS) assert.ok(id in COLORS, `wardrobe: ${id}`);
});

test("no label says who a part is for", () => {
  const coded = /\b(boy|girl|man|woman|male|female|his|her|ladies|mens)\b/i;
  for (const f of LOOK_FIELDS) {
    assert.doesNotMatch(f.label, coded);
    for (const o of f.options) assert.doesNotMatch(o.label, coded, o.id);
  }
});

test("the example pets are valid looks with short names", () => {
  assert.ok(EXAMPLES.length >= 3);
  for (const ex of EXAMPLES) {
    assert.ok(isValid(ex.look), ex.id);
    assert.ok([...ex.name].length <= NAME_MAX, ex.id);
    assert.deepEqual(cleanLook(ex.look), ex.look, ex.id);
  }
  assert.ok(isValid(DEFAULT_LOOK));
});

test("cleanLook refuses what is not an object and repairs the rest", () => {
  for (const raw of [null, undefined, 7, "mira", true, [], [DEFAULT_LOOK]]) {
    assert.equal(cleanLook(raw), null);
  }
  // Nothing picked: every field is off where it can be off, plain where
  // it cannot, and never a starter pet's own parts.
  const empty = cleanLook({})!;
  assert.ok(isValid(empty));
  for (const f of LOOK_FIELDS) {
    const off = f.options.some((o) => o.id === "none");
    assert.equal(empty[f.key], off ? "none" : PLAIN_LOOK[f.key], f.key);
    assert.equal(empty[f.key], fallbackOf(f), f.key);
  }
  const mixed = cleanLook({
    skin: "s3",
    hair: 15,
    hairStyle: "mullet",
    headwear: "turban",
    toString: "x",
    extra: true,
  });
  assert.deepEqual(mixed, { ...empty, skin: "s3", headwear: "turban" });
  assert.notEqual(cleanLook(DEFAULT_LOOK), DEFAULT_LOOK, "a copy");
});

test("a part that is gone from a save does not grow somebody else's", () => {
  // The first starter wears stubble, glasses, locs and a sweater; a save
  // whose ids went stale must not come back wearing them.
  const stale = cleanLook({
    ...EXAMPLES[4]!.look,
    facialHair: "goatee",
    glasses: "monocle",
    hairStyle: "mullet",
    outfit: "cape",
  })!;
  assert.equal(stale.facialHair, "none");
  assert.equal(stale.glasses, "none");
  assert.equal(stale.hairStyle, "none");
  assert.equal(stale.outfit, PLAIN_LOOK.outfit);
  assert.equal(stale.mobility, EXAMPLES[4]!.look.mobility, "the rest stays");
  assert.equal(stale.skin, EXAMPLES[4]!.look.skin);
});

test("the starter cast keeps its range", () => {
  const looks = EXAMPLES.map((e) => e.look);
  const all = (key: keyof Look): Set<string> =>
    new Set(looks.map((l) => l[key]));
  assert.equal(new Set(EXAMPLES.map((e) => e.id)).size, EXAMPLES.length);
  assert.equal(new Set(EXAMPLES.map((e) => e.name)).size, EXAMPLES.length);
  assert.ok(all("skin").size >= 5, "nearly every tone");
  assert.ok(all("build").size >= 4, "every build");
  for (const id of ["wheelchair", "prosthesis"]) {
    assert.ok(all("mobility").has(id), id);
  }
  for (const id of ["aid", "implant"]) assert.ok(all("hearing").has(id), id);
  for (const id of ["cat", "plant"]) assert.ok(all("species").has(id), id);
  // A line about eating never sits on a big build.
  const food = /snack|spice|soup|cake|eat|hungry|food/i;
  for (const e of EXAMPLES) {
    if (food.test(e.blurb)) {
      assert.ok(["small", "slim"].includes(e.look.build), e.id);
    }
  }
});

test("randomLook is repeatable, valid and varied", () => {
  assert.deepEqual(randomLook(42), randomLook(42));
  const seen = new Map<string, Set<string>>();
  for (let seed = 0; seed < 400; seed++) {
    const look = randomLook(seed);
    assert.ok(isValid(look), `seed ${seed}`);
    for (const f of LOOK_FIELDS) {
      if (!seen.has(f.key)) seen.set(f.key, new Set());
      seen.get(f.key)!.add(look[f.key]);
    }
  }
  for (const f of LOOK_FIELDS) {
    assert.equal(seen.get(f.key)!.size, f.options.length, f.key);
  }
});

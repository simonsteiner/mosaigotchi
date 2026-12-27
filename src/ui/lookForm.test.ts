// The parts of the creator that need no page: which starter a look is, and
// which fields make no difference on a look.

import assert from "node:assert/strict";
import { test } from "node:test";

import { petImage } from "../engine/draw/pet.ts";
import {
  EXAMPLES,
  LOOK_FIELDS,
  PLAIN_LOOK,
  randomLook,
  type Look,
} from "../engine/looks.ts";
import type { PoseId } from "../engine/types.ts";
import {
  foldNote,
  idleFieldsOf,
  idleOptions,
  labelOf,
  starterOf,
} from "./lookForm.ts";

function same(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** The picture of `look` with one field set to another of its options. */
function drawn(look: Look, key: keyof Look, id: string): Uint8Array {
  const other = { ...look, [key]: id } as Look;
  return petImage(other, "neutral", "stand").img.data;
}

test("every starter pet is found by a copy of its own look", () => {
  for (const ex of EXAMPLES) {
    assert.equal(starterOf({ ...ex.look })?.id, ex.id);
  }
});

test("a look one field away from a starter is the owner's own mix", () => {
  for (const ex of EXAMPLES) {
    for (const field of LOOK_FIELDS) {
      const other = field.options.find((o) => o.id !== ex.look[field.key]);
      if (!other) continue;
      const mix = { ...ex.look, [field.key]: other.id } as Look;
      const found = starterOf(mix);
      // It may happen to be another starter, never the one it left.
      assert.notEqual(found?.id, ex.id, `${ex.id} with another ${field.key}`);
    }
  }
});

test("an idle field is one no option of which changes the picture", () => {
  const looks = [
    ...EXAMPLES.map((ex) => ex.look),
    randomLook(1),
    randomLook(2),
  ];
  for (const look of looks) {
    const idle = idleFieldsOf(idleOptions(look));
    const now = petImage(look, "neutral", "stand").img.data;
    for (const field of LOOK_FIELDS) {
      const others = field.options.filter((o) => o.id !== look[field.key]);
      const seen = others.some((o) => !same(now, drawn(look, field.key, o.id)));
      assert.equal(idle.has(field.key), !seen && others.length > 0, field.key);
    }
  }
});

test("what kind of pet it is always shows", () => {
  for (const ex of EXAMPLES) {
    const idle = idleFieldsOf(idleOptions(ex.look));
    assert.equal(idle.has("species"), false, ex.id);
  }
});

const SPECIES = ["human", "cat", "plant"] as const;
/** A look that wears something in every colour. */
const WORN: Look = {
  ...PLAIN_LOOK,
  hairStyle: "crop",
  headwear: "headband",
  glasses: "round",
};

test("every option of every field shows on every species", () => {
  for (const species of SPECIES) {
    const look: Look = { ...WORN, species };
    for (const field of LOOK_FIELDS) {
      const seen = new Map<string, string>();
      for (const o of field.options) {
        const key = drawn(look, field.key, o.id).join();
        const where = `${species} ${field.key}: ${o.id} is ${seen.get(key)}`;
        assert.ok(!seen.has(key), where);
        seen.set(key, o.id);
      }
    }
  }
});

test("only what is covered or has nothing to colour is ever idle", () => {
  const colours = ["accent", "gear", "hair"];
  const covered = ["hairStyle", "earrings"];
  const wraps = ["hijab", "turban"];
  for (let seed = 0; seed < 60; seed++) {
    const look = randomLook(seed);
    for (const key of idleFieldsOf(idleOptions(look))) {
      const why = `${key} on ${JSON.stringify(look)}`;
      if (colours.includes(key)) continue;
      assert.ok(covered.includes(key) && wraps.includes(look.headwear), why);
    }
  }
});

test("a field that is not seen shows in no other pose either", () => {
  const poses: readonly PoseId[] = ["cheer", "walk", "lie"];
  const looks = [
    ...EXAMPLES.map((ex) => ex.look),
    ...SPECIES.map((species): Look => ({
      ...WORN,
      species,
      headwear: "hijab",
    })),
  ];
  for (const look of looks) {
    for (const key of idleFieldsOf(idleOptions(look))) {
      const field = LOOK_FIELDS.find((f) => f.key === key)!;
      for (const pose of poses) {
        const now = petImage(look, "happy", pose).img.data;
        for (const o of field.options) {
          const other = { ...look, [key]: o.id } as Look;
          const then = petImage(other, "happy", pose).img.data;
          assert.ok(same(now, then), `${key} ${o.id} in ${pose}`);
        }
      }
    }
  }
});

test("a field is named after what it colours on the species", () => {
  const skin = LOOK_FIELDS.find((f) => f.key === "skin")!;
  const names = SPECIES.map((species) => labelOf(skin, { ...WORN, species }));
  assert.deepEqual(names, ["Skin", "Muzzle and paws", "Pot"]);
  const eyes = LOOK_FIELDS.find((f) => f.key === "eyes")!;
  assert.equal(labelOf(eyes, { ...WORN, species: "cat" }), "Eye shape");
});

test("a colour with nothing to colour is idle, and wakes with its part", () => {
  // Found by looking, not by knowing the parts: a starter with an idle
  // colour field, and the pick field whose other option brings it back.
  const swatches = LOOK_FIELDS.filter((f) => f.kind === "swatch");
  const picks = LOOK_FIELDS.filter((f) => f.kind === "pick");
  let woke = 0;
  for (const ex of EXAMPLES) {
    const idle = idleFieldsOf(idleOptions(ex.look));
    for (const colour of swatches) {
      if (!idle.has(colour.key)) continue;
      const wakes = picks.some((part) =>
        part.options.some((o) => {
          const worn = { ...ex.look, [part.key]: o.id } as Look;
          // Some other colour shows on the pet that wears the part.
          const now = petImage(worn, "neutral", "stand").img.data;
          return colour.options.some(
            (c) =>
              c.id !== worn[colour.key] &&
              !same(now, drawn(worn, colour.key, c.id)),
          );
        }),
      );
      if (wakes) woke++;
    }
  }
  assert.ok(woke > 0);
});

test("an idle option is one that would change nothing if it were picked", () => {
  const looks = [...EXAMPLES.map((ex) => ex.look), randomLook(3)];
  for (const look of looks) {
    const idle = idleOptions(look);
    const now = petImage(look, "neutral", "stand").img.data;
    for (const field of LOOK_FIELDS) {
      const unseen = idle.get(field.key);
      assert.ok(unseen, field.key);
      assert.equal(unseen.has(look[field.key]), false, "never the picked one");
      for (const o of field.options) {
        if (o.id === look[field.key]) continue;
        const changes = !same(now, drawn(look, field.key, o.id));
        assert.equal(unseen.has(o.id), !changes, `${field.key} ${o.id}`);
      }
    }
  }
});

test("a single option can rest in a field that otherwise shows", () => {
  // The button of a cap is all rim light, and yellow and green share one.
  const idle = idleOptions({ ...PLAIN_LOOK, headwear: "cap", gear: "yellow" });
  assert.deepEqual([...idle.get("gear")!], ["green"]);
  assert.equal(idleFieldsOf(idle).has("gear"), false);
});

test("a fold says how many of its fields are not seen", () => {
  assert.equal(foldNote(0, 4), "");
  assert.equal(foldNote(3, 4), "3 of 4 not seen");
  assert.equal(foldNote(4, 4), "not seen on this look");
  assert.equal(foldNote(1, 1), "not seen on this look");
});

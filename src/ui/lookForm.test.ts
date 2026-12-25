// The parts of the creator that need no page: which starter a look is, and
// which fields make no difference on a look.

import assert from "node:assert/strict";
import { test } from "node:test";

import { petImage } from "../engine/draw/pet.ts";
import {
  EXAMPLES,
  LOOK_FIELDS,
  randomLook,
  type Look,
} from "../engine/looks.ts";
import { foldNote, idleFieldsOf, idleOptions, starterOf } from "./lookForm.ts";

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
  // Found by looking: some starter has a field with an option that shows
  // and one that does not (a mark under the hair, say).
  const partly = EXAMPLES.some((ex) => {
    const idle = idleOptions(ex.look);
    const fields = idleFieldsOf(idle);
    return LOOK_FIELDS.some(
      (f) => !fields.has(f.key) && (idle.get(f.key)?.size ?? 0) > 0,
    );
  });
  assert.equal(partly, true);
});

test("a fold says how many of its fields are not seen", () => {
  assert.equal(foldNote(0, 4), "");
  assert.equal(foldNote(3, 4), "3 of 4 not seen");
  assert.equal(foldNote(4, 4), "not seen on this look");
  assert.equal(foldNote(1, 1), "not seen on this look");
});

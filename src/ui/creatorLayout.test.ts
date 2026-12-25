// The creator is generated from the engine's look table: whatever fields
// and options the table holds, each one gets exactly one control in one
// fold, and the tiles' portraits are cut in whole pixels.

import assert from "node:assert/strict";
import { test } from "node:test";

import { LOOK_FIELDS, type LookField } from "../engine/looks.ts";
import {
  STEPPER_FROM,
  controlKind,
  controlName,
  foldsOf,
} from "./creatorLayout.ts";
import { portraitCrop } from "./portrait.ts";

test("every field of the look table sits in exactly one fold", () => {
  const folds = foldsOf(LOOK_FIELDS);
  const placed = folds.flatMap((fold) => fold.fields.map((f) => f.key));
  assert.deepEqual([...placed].sort(), LOOK_FIELDS.map((f) => f.key).sort());
  assert.equal(new Set(placed).size, placed.length);
  assert.ok(folds.length >= 3 && folds.length <= 6, "a few folds, not a wall");
  for (const fold of folds) assert.ok(fold.fields.length > 0, fold.label);
  assert.equal(new Set(folds.map((f) => f.id)).size, folds.length);
});

test("a fold keeps the table's order", () => {
  const order = LOOK_FIELDS.map((f) => f.key);
  for (const fold of foldsOf(LOOK_FIELDS)) {
    const at = fold.fields.map((f) => order.indexOf(f.key));
    assert.deepEqual(
      at,
      [...at].sort((a, b) => a - b),
      fold.label,
    );
  }
});

test("a field no fold knows still gets a control, in a last fold", () => {
  const extra = {
    key: "tail",
    label: "Tail",
    kind: "pick",
    options: [{ id: "none", label: "None" }],
  } as unknown as LookField;
  const folds = foldsOf([...LOOK_FIELDS, extra]);
  const last = folds[folds.length - 1]!;
  assert.deepEqual(
    last.fields.map((f) => f.key),
    ["tail"],
  );
});

test("the kind of control follows the kind and length of the field", () => {
  const pick = (n: number): LookField =>
    ({
      key: "glasses",
      label: "Glasses",
      kind: "pick",
      options: Array.from({ length: n }, (_, i) => ({
        id: `o${i}`,
        label: `Option ${i}`,
      })),
    }) as LookField;
  assert.equal(controlKind(pick(2)), "pills");
  assert.equal(controlKind(pick(STEPPER_FROM - 1)), "pills");
  assert.equal(controlKind(pick(STEPPER_FROM)), "stepper");
  assert.equal(controlKind({ ...pick(12), kind: "swatch" }), "swatch");
  for (const field of LOOK_FIELDS) {
    assert.ok(field.options.length > 0, field.key);
    if (field.kind === "swatch") {
      for (const o of field.options) {
        assert.equal(typeof o.swatch, "number", `${field.key} ${o.id}`);
      }
    }
  }
});

test("control names are unique and cannot clash with the page's own", () => {
  const names = LOOK_FIELDS.map((f) => controlName(f.key));
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.match(name, /^look-/);
});

test("a portrait is cut in whole pixels and fills its tile", () => {
  for (const room of [44, 60, 72, 91, 146, 180, 219, 273, 400]) {
    const { side, zoom, headroom } = portraitCrop(room);
    assert.ok(Number.isInteger(side) && Number.isInteger(zoom));
    assert.ok(zoom >= 1);
    assert.ok(side * zoom <= room, `${room}: fits`);
    assert.ok(side * zoom > room * 0.8, `${room}: fills ${side * zoom}`);
    assert.ok(side >= 44 && side <= 58, `${room}: ${side} pet pixels`);
    assert.ok(headroom >= 0 && headroom < side);
  }
});

test("a tile narrower than the tight crop still gets a picture", () => {
  const { side, zoom } = portraitCrop(30);
  assert.equal(zoom, 1);
  assert.equal(side, 30);
});

// The body side: every build, outfit, leg style, mobility aid and species
// draws in every pose, keeps inside the layer, and puts the free hand
// where a prop can go.

import assert from "node:assert/strict";
import { test } from "node:test";

import { HEAD_Y, petImage, type PetImage } from "../draw/pet.ts";
import { bounds, getPx } from "../img.ts";
import { DEFAULT_LOOK } from "../looks.ts";
import { C, paintOf } from "../palette.ts";
import { PX, type Look, type Part, type PoseId } from "../types.ts";
import {
  BODY_FIELDS,
  BUILD,
  LEG_STYLE,
  MOBILITY,
  OUTFIT,
  bodyLayers,
} from "./bodies.ts";
import { dressed, flipped, moved } from "./bodyOps.ts";
import { HEAD_W, SPECIES } from "./heads.ts";

const POSES: readonly PoseId[] = [
  "stand",
  "cheer",
  "walk",
  "hold",
  "lie",
  "dance",
];
const ids = <T extends object>(table: T) => Object.keys(table) as (keyof T)[];
const PLAIN: Look = {
  ...DEFAULT_LOOK,
  species: "human",
  hairStyle: "none",
  headwear: "none",
};

/** Every body a look can have: one look per combination of body options. */
function bodies(): Look[] {
  const out: Look[] = [];
  for (const species of ids(SPECIES)) {
    for (const build of ids(BUILD)) {
      for (const mobility of ids(MOBILITY)) {
        const base = { ...PLAIN, species, build, mobility };
        for (const outfit of ids(OUTFIT)) {
          for (const legStyle of ids(LEG_STYLE)) {
            out.push({ ...base, outfit, legStyle });
          }
        }
      }
    }
  }
  return out;
}

const name = (l: Look, pose: string, frame: number): string =>
  [l.species, l.build, l.outfit, l.legStyle, l.mobility, pose, frame].join(" ");

/** The box of a stack of parts, from the head's corner. */
function boxOf(parts: readonly Part[]) {
  const x0 = Math.min(...parts.map((p) => p.x));
  const x1 = Math.max(...parts.map((p) => p.x + p.w - 1));
  return { x0, x1 };
}

test("the form lists every body option under a plain label", () => {
  const tables = {
    build: BUILD,
    outfit: OUTFIT,
    legStyle: LEG_STYLE,
    mobility: MOBILITY,
  };
  for (const [key, table] of Object.entries(tables)) {
    const field = BODY_FIELDS.find((f) => f.key === key);
    assert.deepEqual(
      field?.options.map((o) => o.id),
      Object.keys(table),
      key,
    );
    for (const o of field?.options ?? [])
      assert.match(o.label, /^[A-Z][a-z ]+$/);
  }
  assert.ok(ids(BUILD).length >= 3);
});

test("no option of how a pet gets around reads as a lack", () => {
  const field = BODY_FIELDS.find((f) => f.key === "mobility")!;
  assert.doesNotMatch(field.label, /mobility/i);
  for (const o of field.options) {
    assert.doesNotMatch(o.label, /^(none|no|without)\b/i, o.id);
  }
  assert.deepEqual(
    field.options.map((o) => o.id),
    ["none", "wheelchair", "prosthesis"],
    "the ids a save holds stay",
  );
});

test("every body draws in every pose and frame, clear of the layer's border", () => {
  for (const look of bodies()) {
    for (const pose of POSES) {
      for (const frame of [0, 1] as const) {
        const pet = petImage(look, "neutral", pose, { frame });
        const box = bounds(pet.img);
        const where = name(look, pose, frame);
        assert.ok(box.x0 > 0 && box.y0 > 0, where);
        assert.ok(box.x1 < pet.img.w - 1 && box.y1 < pet.img.h - 1, where);
        assert.ok(box.x1 - box.x0 < 80 && box.y1 - box.y0 < 80, where);
      }
    }
  }
});

test("the free hand is on the pet, right of its centre line", () => {
  for (const look of bodies()) {
    for (const pose of ["stand", "cheer", "hold", "walk", "dance"] as const) {
      const pet = petImage(look, "neutral", pose, { edge: false });
      const where = name(look, pose, 0);
      assert.notEqual(getPx(pet.img, pet.hand.x, pet.hand.y), PX.Clear, where);
      assert.ok(pet.hand.x > pet.axis, where);
    }
  }
});

test("walking and dancing have two different frames", () => {
  for (const look of bodies()) {
    for (const pose of ["walk", "dance"] as const) {
      const a = petImage(look, "neutral", pose, { frame: 0 });
      const b = petImage(look, "neutral", pose, { frame: 1 });
      assert.notDeepEqual(a.img.data, b.img.data, name(look, pose, 0));
    }
  }
});

test("only a pet that can lie down is turned over", () => {
  for (const look of bodies()) {
    const seated = look.mobility === "wheelchair";
    assert.equal(
      bodyLayers(look, "lie", 0).turn,
      !seated,
      name(look, "lie", 0),
    );
    assert.equal(bodyLayers(look, "stand", 0).turn, false);
  }
});

test("the wheelchair is wider than the head and has its rims and handles", () => {
  for (const build of ids(BUILD)) {
    const look: Look = { ...PLAIN, build, mobility: "wheelchair" };
    const body = bodyLayers(look, "stand", 0);
    const box = boxOf(body.back);
    assert.ok(box.x0 < 0 && box.x1 >= HEAD_W, build);
    const codes = new Set(body.back.flatMap((p) => [...p.data]));
    assert.ok(codes.has(PX.Gear + 1), "hand rims in the gear colour");
  }
});

/** How many pixels of the colours `of` rows y0 to y1 hold, from x0 on. */
function count(
  pet: PetImage,
  of: readonly number[],
  x0: number,
  y0: number,
  y1 = pet.img.h - 1,
): number {
  let n = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x < pet.img.w; x++) {
      if (of.includes(getPx(pet.img, x, y))) n++;
    }
  }
  return n;
}

test("a prosthetic leg shows its metal under any leg wear", () => {
  const flat = { edge: false, rim: false } as const;
  for (const legStyle of ids(LEG_STYLE)) {
    const look: Look = { ...PLAIN, legStyle, mobility: "prosthesis" };
    const pet = petImage(look, "neutral", "stand", flat);
    const plain = petImage({ ...look, mobility: "none" }, "neutral", "stand", {
      ...flat,
    });
    let changed = 0;
    let left = 0;
    pet.img.data.forEach((c, i) => {
      if (c === plain.img.data[i]) return;
      changed++;
      if (i % pet.img.w < pet.axis) left++;
    });
    assert.ok(changed >= 16, `${legStyle}: ${changed} pixels differ`);
    assert.equal(left, 0, `${legStyle}: the other leg is as picked`);
    // The metal is the longest part of the leg (12 rows from the hip):
    // more pylon and joint than socket, so it never reads as a sock.
    const hip = HEAD_Y + 44;
    const steel = [C.Silver, C.Grey];
    const metal = count(pet, steel, pet.axis, hip, hip + 11);
    const socket = count(pet, paintOf(look).ramps[5]!, pet.axis, hip, hip + 11);
    assert.ok(metal >= 8, `${legStyle}: ${metal} pixels of pylon`);
    assert.ok(metal > socket, `${legStyle}: ${metal} metal, ${socket} socket`);
  }
});

test("trousers stay trousers on a prosthetic leg", () => {
  const flat = { edge: false, rim: false } as const;
  const base: Look = { ...PLAIN, mobility: "prosthesis" };
  const img = (legStyle: Look["legStyle"]): PetImage =>
    petImage({ ...base, legStyle }, "neutral", "stand", flat);
  const trousers = img("trousers");
  const shorts = img("shorts");
  assert.notDeepEqual(trousers.img.data, shorts.img.data);
  // Cloth below the knee on the leg with the prosthesis, which shorts
  // do not have.
  const shin = HEAD_Y + 44 + 5;
  const cloth = paintOf(base).ramps[3]![1];
  assert.ok(count(trousers, [cloth], trousers.axis, shin) >= 6);
  assert.equal(count(shorts, [cloth], shorts.axis, shin), 0);
});

test("a cat's tail stays beside its own body", () => {
  for (const build of ids(BUILD)) {
    const look: Look = { ...PLAIN, species: "cat", build };
    const box = boxOf(bodyLayers(look, "stand", 0).back);
    assert.ok(box.x0 >= -8, `${build}: tail starts at ${box.x0}`);
  }
});

test("every outfit and leg wear is its own picture on every species", () => {
  for (const species of ids(SPECIES)) {
    for (const mobility of ids(MOBILITY)) {
      for (const build of ids(BUILD)) {
        const seen = new Set<string>();
        for (const outfit of ids(OUTFIT)) {
          for (const legStyle of ids(LEG_STYLE)) {
            const look = { ...PLAIN, species, mobility, build };
            const worn: Look = { ...look, outfit, legStyle };
            seen.add(petImage(worn, "neutral", "stand").img.data.join());
          }
        }
        const all = ids(OUTFIT).length * ids(LEG_STYLE).length;
        assert.equal(seen.size, all, `${species} ${mobility} ${build}`);
      }
    }
  }
});

test("a dressed pot keeps a lip and a foot of bare clay", () => {
  for (const build of ids(BUILD)) {
    for (const outfit of ids(OUTFIT)) {
      const look: Look = { ...PLAIN, species: "plant", build, outfit };
      const flat = { edge: false, rim: false } as const;
      const pet = petImage(look, null, "stand", flat);
      const clay = paintOf(look).ramps[6]!;
      const where = `${build} ${outfit}`;
      assert.ok(count(pet, clay, 0, HEAD_Y + 32, HEAD_Y + 35) >= 40, where);
      if (OUTFIT[outfit] === OUTFIT.tunic) continue; // its hem hangs over
      assert.ok(count(pet, clay, 0, HEAD_Y + 42, HEAD_Y + 44) >= 20, where);
    }
  }
});

test("an outfit keeps the shape of the torso it is cut to", () => {
  for (const build of ids(BUILD)) {
    for (const outfit of ids(OUTFIT)) {
      const base = BUILD[build].torso;
      const worn = dressed(base, OUTFIT[outfit].over);
      worn.data.forEach((c, i) => {
        assert.equal(
          c === PX.Clear,
          base.data[i] === PX.Clear,
          `${build} ${outfit}`,
        );
        assert.ok(c === PX.Clear || c <= PX.Shade);
      });
    }
  }
});

test("a part mirrored twice is itself, and a move keeps its pixels", () => {
  const arm = BUILD.slim.torso;
  const twice = flipped(flipped(arm));
  assert.deepEqual(
    [twice.x, twice.y, [...twice.data]],
    [arm.x, arm.y, [...arm.data]],
  );
  const far = moved(arm, 3, -2);
  assert.deepEqual([far.x, far.y], [arm.x + 3, arm.y - 2]);
  assert.equal(far.data, arm.data);
  assert.equal(moved(arm, 0, 0), arm);
});

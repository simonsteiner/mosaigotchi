// The downloaded sprites.h has to compile and has to hold the same art the
// simulator draws, so this reads the header back the way a C compiler
// would: defines, array lengths, values.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";

import { EMOTES } from "../engine/emotes.ts";
import { HEAD_X, HEAD_Y, LAYER_H, LAYER_W } from "../engine/draw/pet.ts";
import {
  BIG_GLYPHS,
  SMALL_GLYPHS,
  bigRows,
  boldRows,
  smallRows,
} from "../engine/font.ts";
import { DISPLAY_GLYPHS, displayRows } from "../engine/fontDisplay.ts";
import {
  C,
  COLORS,
  DARKER,
  HAIR_COLORS,
  IRIS,
  PALE,
  SKIN,
  paintOf,
  rgb565Of,
} from "../engine/palette.ts";
import { ARMS } from "../engine/parts/bodyPose.ts";
import * as HEAD from "../engine/parts/heads.ts";
import { GRIP, PROPS } from "../engine/props.ts";
import { PX, SCREEN, SLOT_END, type SpriteFrame } from "../engine/types.ts";
import { PARTS, PART_MODULES, isPart } from "./artIndex.ts";
import { buildSpritesHeader } from "./cExporter.ts";

const header = buildSpritesHeader();
/** The header as the compiler sees it: comments gone. */
const code = header.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

const defines = new Map<string, number>();
for (const m of code.matchAll(/^#define (\w+) \(?(-?\d+)\)?$/gm)) {
  defines.set(m[1]!, Number(m[2]));
}

/** Every flat `static const type NAME[...] = { ... };` array, by name. */
const arrays = new Map<string, { type: string; values: number[] }>();
for (const m of code.matchAll(
  /^static const (\w+) (\w+)\[[^\]]*\] = \{([^{}]*)\};/gm,
)) {
  const values = m[3]!
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .map(Number);
  arrays.set(m[2]!, { type: m[1]!, values });
}

function array(type: string, name: string): number[] {
  const found = arrays.get(name);
  assert.ok(found, `no array ${name}`);
  assert.equal(found.type, type, name);
  return found.values;
}

/** "laptopRed" to "LAPTOP_RED", as the exporter names things. */
function cName(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
}

/** The rows of a font table: `NAME[COUNT][rows] = { {..}, {..} };`. */
function glyphTable(name: string, rows: number): number[][] {
  const m = code.match(
    new RegExp(`${name}\\[[^\\]]*\\]\\[${rows}\\] = \\{([\\s\\S]*?)\\n\\};`),
  );
  assert.ok(m, `no ${rows} row table ${name}`);
  return [...m[1]!.matchAll(/\{([^}]*)\}/g)].map((g) =>
    g[1]!.split(",").map(Number),
  );
}

test("the header is guarded and includes stdint", () => {
  assert.match(
    header,
    /#ifndef MOSAIGOTCHI_SPRITES_H\n#define MOSAIGOTCHI_SPRITES_H\n/,
  );
  assert.match(header, /\n#endif[^\n]*\n$/);
  assert.match(header, /^#include <stdint\.h>$/m);
  assert.equal(defines.get("MOSAIGOTCHI_SCREEN"), SCREEN);
});

test("no comment swallows code", () => {
  // A glyph such as "/" inside a comment must not open or close one.
  assert.ok(!code.includes("/*") && !code.includes("*/"));
  const open = (code.match(/\{/g) ?? []).length;
  assert.equal(open, (code.match(/\}/g) ?? []).length);
  const wide = [...code].find((ch) => (ch.codePointAt(0) ?? 0) > 127);
  assert.equal(wide, undefined, "non ASCII outside a comment");
});

test("every identifier carries the prefix, and none is used twice", () => {
  const names = [
    ...code.matchAll(/^#define (\w+)/gm),
    ...code.matchAll(/^static const \w+ (\w+)\[/gm),
  ].map((m) => m[1]!);
  assert.ok(names.length > 100);
  for (const name of names) assert.match(name, /^MOSAIGOTCHI_/);
  assert.equal(new Set(names).size, names.length);
});

test("the palette is the simulator's 32 colours in RGB565", () => {
  const palette = array("uint16_t", "MOSAIGOTCHI_PALETTE_RGB565");
  assert.equal(palette.length, 32);
  palette.forEach((value, i) =>
    assert.equal(value, rgb565Of(i), `colour ${i}`),
  );
  assert.equal(palette[0], 0, "index 0 is pixel off");
  assert.equal(palette[1], 0xffff, "white");
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_DARKER"), [...DARKER]);
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_PALE"), [...PALE]);
  assert.equal(Object.keys(C).length, 32);
  for (const [name, index] of Object.entries(C)) {
    assert.equal(defines.get("MOSAIGOTCHI_COLOR_" + cName(name)), index, name);
  }
});

test("the pixel codes match the engine's", () => {
  for (const [name, value] of Object.entries(PX)) {
    assert.equal(defines.get("MOSAIGOTCHI_PX_" + name.toUpperCase()), value);
  }
});

/** A table of the look's colours, read back as rows by id. */
function lookTable(name: string, per: number): Map<string, number[]> {
  const id = "MOSAIGOTCHI_" + name;
  const values = array("uint8_t", id);
  const count = defines.get(id + "_COUNT");
  assert.equal(values.length, (count ?? -1) * per, name);
  const rows = new Map<string, number[]>();
  for (const [key, index] of defines) {
    if (!key.startsWith(id + "_") || key === id + "_COUNT") continue;
    rows.set(
      key.slice(id.length + 1),
      values.slice(index * per, index * per + per),
    );
  }
  assert.equal(rows.size, count, name);
  return rows;
}

test("the look's colour tables are the engine's, by id", () => {
  const tones = lookTable("TONE", 5);
  for (const [id, t] of Object.entries(SKIN)) {
    assert.deepEqual(tones.get(cName(id)), [...t.ramp, t.line, t.blush], id);
  }
  assert.equal(tones.size, Object.keys(SKIN).length);
  const tables = [
    ["HAIR", HAIR_COLORS],
    ["CLOTH", COLORS],
  ] as const;
  for (const [name, table] of tables) {
    const rows = lookTable(name, 3);
    assert.equal(rows.size, Object.keys(table).length, name);
    for (const [id, ramp] of Object.entries(table)) {
      assert.deepEqual(rows.get(cName(id)), [...ramp], `${name} ${id}`);
    }
  }
  const irises = lookTable("IRIS", 1);
  for (const [id, c] of Object.entries(IRIS)) {
    assert.deepEqual(irises.get(cName(id)), [c], id);
  }
  // A plain look's paint is made of rows of these tables.
  const look = {
    species: "human",
    skin: "s2",
    hair: "blue",
    top: "red",
    legs: "mint",
    accent: "pink",
    gear: "white",
    iris: "teal",
  };
  const paint = paintOf(look);
  assert.deepEqual(tones.get("S2")?.slice(0, 3), [...paint.ramps[0]!]);
  assert.deepEqual(lookTable("HAIR", 3).get("BLUE"), [...paint.ramps[1]!]);
  assert.deepEqual(lookTable("CLOTH", 3).get("RED"), [...paint.ramps[2]!]);
  assert.equal(tones.get("S2")?.[3], paint.line);
  assert.equal(tones.get("S2")?.[4], paint.blush);
  assert.equal(irises.get("TEAL")?.[0], paint.iris);
});

test("the anchors of the pet's layer are exported", () => {
  const want: Record<string, number> = {
    LAYER_W,
    LAYER_H,
    HEAD_X,
    HEAD_Y,
    HEAD_W: HEAD.HEAD_W,
    HEAD_H: HEAD.HEAD_H,
    HEAD_CX: HEAD.HEAD_CX,
    HEAD_CY: HEAD.HEAD_CY,
    MOUTH_X: HEAD.MOUTH_X,
    MOUTH_Y: HEAD.MOUTH_Y,
  };
  for (const [name, value] of Object.entries(want)) {
    assert.equal(defines.get("MOSAIGOTCHI_" + name), value, name);
  }
  for (const [id, arm] of Object.entries(ARMS)) {
    const key = `MOSAIGOTCHI_ARM_${cName(id)}_HAND_`;
    assert.equal(defines.get(key + "X"), arm.hand.x, id);
    assert.equal(defines.get(key + "Y"), arm.hand.y, id);
  }
  assert.match(header, /paintOf\(\) in src\/engine\/palette\.ts/);
});

test("every art module of the parts folder is in the index", async () => {
  const dir = new URL("../engine/parts/", import.meta.url);
  const files = readdirSync(dir).filter(
    (f) => f.endsWith(".ts") && !f.endsWith(".test.ts"),
  );
  let count = 0;
  for (const file of files) {
    const module: Record<string, unknown> = await import(
      new URL(file, dir).href
    );
    const parts = Object.entries(module).filter(([, v]) => isPart(v));
    if (parts.length === 0) continue;
    assert.ok(
      file.slice(0, -3) in PART_MODULES,
      `parts/${file} holds art: add it to PART_MODULES in hal/artIndex.ts`,
    );
    for (const [name, p] of parts) {
      assert.equal(PARTS[name], p, `${name} of parts/${file}`);
      count++;
    }
  }
  assert.equal(count, Object.keys(PARTS).length, "two parts share a name");
  assert.ok(count > 100, "the pet has well over a hundred parts");
});

/** Every code a sprite may hold: palette, slots, the look's own, clear. */
const CODES = new Set<number>([
  ...Array.from({ length: SLOT_END }, (_, i) => i),
  ...Object.values(PX),
]);

function sameSprite(id: string, s: SpriteFrame): void {
  assert.equal(defines.get(id + "_W"), s.w, id);
  assert.equal(defines.get(id + "_H"), s.h, id);
  const data = array("uint8_t", id);
  assert.equal(data.length, s.w * s.h, id);
  assert.deepEqual(data, [...s.data], id);
  for (const value of data) assert.ok(CODES.has(value), `${id}: ${value}`);
}

test("every part is exported with its pixels and its offsets", () => {
  let negative = 0;
  for (const [name, p] of Object.entries(PARTS)) {
    const id = "MOSAIGOTCHI_SPR_PART_" + name;
    sameSprite(id, p);
    assert.equal(defines.get(id + "_DX"), p.x, id);
    assert.equal(defines.get(id + "_DY"), p.y, id);
    if (p.x < 0 || p.y < 0) negative++;
  }
  assert.ok(negative > 0, "parts reach left of and above the head's corner");
});

test("every prop is exported, a held one with where the hand grips", () => {
  for (const [name, s] of Object.entries(PROPS)) {
    const id = "MOSAIGOTCHI_SPR_PROP_" + cName(name);
    sameSprite(id, s);
    assert.equal(defines.has(id + "_DX"), false, "a scene places a prop");
    const grip = (GRIP as Record<string, readonly [number, number]>)[name];
    assert.equal(defines.get(id + "_GX"), grip?.[0], id);
    assert.equal(defines.get(id + "_GY"), grip?.[1], id);
  }
  assert.ok(Object.keys(GRIP).length > 0);
});

test("every emote is exported", () => {
  for (const [name, s] of Object.entries(EMOTES)) {
    sameSprite("MOSAIGOTCHI_SPR_EMOTE_" + cName(name), s);
  }
});

test("the header holds no sprite the engine does not have", () => {
  const sprites = [...defines.keys()].filter(
    (d) => d.startsWith("MOSAIGOTCHI_SPR_") && d.endsWith("_W"),
  );
  assert.equal(
    sprites.length,
    Object.keys(PARTS).length +
      Object.keys(PROPS).length +
      Object.keys(EMOTES).length,
  );
});

test("the fonts are exported with a codepoint for every glyph", () => {
  const fonts: [string, string[], (ch: string) => readonly number[]][] = [
    ["MOSAIGOTCHI_FONT_BIG", Object.keys(BIG_GLYPHS), bigRows],
    ["MOSAIGOTCHI_FONT_BOLD", Object.keys(BIG_GLYPHS), boldRows],
    ["MOSAIGOTCHI_FONT_SMALL", Object.keys(SMALL_GLYPHS), smallRows],
    ["MOSAIGOTCHI_FONT_DISPLAY", Object.keys(DISPLAY_GLYPHS), displayRows],
  ];
  for (const [name, chars, rowsOf] of fonts) {
    assert.ok(chars.length > 40, name);
    assert.equal(defines.get(name + "_COUNT"), chars.length);
    assert.deepEqual(
      array("uint16_t", name + "_CODEPOINTS"),
      chars.map((ch) => ch.codePointAt(0)),
    );
    const rows = rowsOf(chars[0]!).length;
    const table = glyphTable(name, rows);
    assert.equal(table.length, chars.length, name);
    chars.forEach((ch, i) => {
      assert.deepEqual(table[i], [...rowsOf(ch)], `${name} '${ch}'`);
    });
  }
  assert.equal(bigRows("A").length, 7);
  assert.equal(smallRows("A").length, 5);
});

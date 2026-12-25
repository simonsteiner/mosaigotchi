// The downloaded sprites.h has to compile and has to hold the same art the
// simulator draws, so this reads the header back the way a C compiler
// would: defines, array lengths, values.

import assert from "node:assert/strict";
import { test } from "node:test";

import { BIG_GLYPHS, SMALL_GLYPHS, bigRows } from "../engine/font.ts";
import { rgb565Of } from "../engine/palette.ts";
import { PROPS } from "../engine/props.ts";
import { BODIES, FACES, HAIR, HEAD } from "../engine/sprites.ts";
import { PX, SCREEN } from "../engine/types.ts";
import { buildSpritesHeader } from "./cExporter.ts";

const header = buildSpritesHeader();
/** The header as the compiler sees it: comments gone. */
const code = header.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

const defines = new Map<string, number>();
for (const m of code.matchAll(/^#define (\w+) (\d+)$/gm)) {
  defines.set(m[1]!, Number(m[2]));
}

/** The numbers of a flat `type NAME[...] = { ... };` array. */
function array(type: string, name: string): number[] {
  const m = code.match(
    new RegExp(`static const ${type} ${name}\\[[^\\]]*\\] = \\{([^{}]*)\\};`),
  );
  assert.ok(m, `no ${type} array ${name}`);
  return m[1]!
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .map(Number);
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

test("the palette is the simulator's 16 colours in RGB565", () => {
  const palette = array("uint16_t", "MOSAIGOTCHI_PALETTE_RGB565");
  assert.equal(palette.length, 16);
  palette.forEach((value, i) =>
    assert.equal(value, rgb565Of(i), `colour ${i}`),
  );
  assert.equal(palette[0], 0, "index 0 is pixel off");
  assert.equal(palette[1], 0xf7bd, "paper white");
});

test("the slot codes match the engine's", () => {
  assert.equal(defines.get("MOSAIGOTCHI_PX_SKIN"), PX.Skin);
  assert.equal(defines.get("MOSAIGOTCHI_PX_HAIR"), PX.Hair);
  assert.equal(defines.get("MOSAIGOTCHI_PX_TOP"), PX.Top);
  assert.equal(defines.get("MOSAIGOTCHI_PX_LEGS"), PX.Legs);
  assert.equal(defines.get("MOSAIGOTCHI_PX_CLEAR"), PX.Clear);
});

test("every sprite has its size and exactly that many pixels", () => {
  const names = [...defines.keys()]
    .filter((d) => d.startsWith("MOSAIGOTCHI_SPR_") && d.endsWith("_W"))
    .map((d) => d.slice(0, -2));
  const expected =
    4 +
    Object.keys(FACES).length +
    Object.keys(BODIES).length +
    Object.keys(HAIR).length +
    Object.keys(PROPS).length;
  assert.equal(
    names.length,
    expected,
    "head, ears, beard, glasses and the groups",
  );
  for (const name of names) {
    const w = defines.get(name + "_W");
    const h = defines.get(name + "_H");
    assert.ok(w && h, name);
    const data = array("uint8_t", name);
    assert.equal(data.length, w * h, name);
    for (const code of data) {
      assert.ok(code <= 19 || code === PX.Clear, `${name}: pixel code ${code}`);
    }
  }
});

test("the head and the props are the art the simulator draws", () => {
  assert.equal(defines.get("MOSAIGOTCHI_SPR_HEAD_W"), 16);
  assert.equal(defines.get("MOSAIGOTCHI_SPR_HEAD_H"), 13);
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_SPR_HEAD"), [...HEAD.data]);
  assert.equal(defines.get("MOSAIGOTCHI_SPR_PROP_CHEESE_W"), PROPS.cheese.w);
  assert.equal(defines.get("MOSAIGOTCHI_SPR_PROP_CHEESE_H"), PROPS.cheese.h);
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_SPR_PROP_CHEESE"), [
    ...PROPS.cheese.data,
  ]);
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_SPR_PROP_LAPTOP_RED"), [
    ...PROPS.laptopRed.data,
  ]);
  assert.deepEqual(array("uint8_t", "MOSAIGOTCHI_SPR_FACE_HAPPY"), [
    ...FACES.happy.data,
  ]);
});

test("both fonts are exported with a codepoint for every glyph", () => {
  const fonts: [string, Readonly<Record<string, string>>][] = [
    ["MOSAIGOTCHI_FONT_BIG", BIG_GLYPHS],
    ["MOSAIGOTCHI_FONT_SMALL", SMALL_GLYPHS],
  ];
  for (const [name, glyphs] of fonts) {
    const chars = Object.keys(glyphs);
    assert.equal(defines.get(name + "_COUNT"), chars.length);
    assert.deepEqual(
      array("uint16_t", name + "_CODEPOINTS"),
      chars.map((ch) => ch.codePointAt(0)),
    );
  }
  const rows = code.match(
    /MOSAIGOTCHI_FONT_BIG\[[^\]]*\]\[7\] = \{\s*\{([^}]*)\}/,
  );
  assert.ok(rows, "the big font is a table of 7 byte rows");
  const first = Object.keys(BIG_GLYPHS)[0]!;
  assert.deepEqual(rows[1]!.split(",").map(Number), bigRows(first));
});

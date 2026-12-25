// Writes the palette, both fonts and every sprite out as a C header, so the
// art drawn for the simulator is the art the firmware compiles in. Pure
// text in, text out: the page turns the string into a download.

import { BIG_GLYPHS, BIG_H, SMALL_GLYPHS, SMALL_H } from "../engine/font.ts";
import { rgb565Of } from "../engine/palette.ts";
import { PROPS } from "../engine/props.ts";
import {
  BEARD,
  BODIES,
  EARS,
  FACES,
  GLASSES,
  HAIR,
  HEAD,
} from "../engine/sprites.ts";
import { PX, SCREEN, type SpriteFrame } from "../engine/types.ts";

function hex(value: number, digits: number): string {
  return "0x" + value.toString(16).toUpperCase().padStart(digits, "0");
}

/** "laptopRed" to "LAPTOP_RED". */
function cName(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
}

function paletteBlock(): string[] {
  const values: string[] = [];
  for (let i = 0; i < 16; i++) values.push(hex(rgb565Of(i), 4));
  return [
    "/* The 16 colours as RGB565. Index 0 is pixel off. */",
    "static const uint16_t MOSAIGOTCHI_PALETTE_RGB565[16] = {",
    "  " + values.slice(0, 8).join(", ") + ",",
    "  " + values.slice(8).join(", ") + ",",
    "};",
  ];
}

/** One glyph per line: its rows as bytes, most significant bit left. */
function fontBlock(
  name: string,
  glyphs: Readonly<Record<string, string>>,
  rows: number,
  hexPerRow: number,
  note: string,
): string[] {
  const chars = Object.keys(glyphs);
  const lines = [
    `/* ${note} MOSAIGOTCHI_${name}_CODEPOINTS maps a glyph index to its character. */`,
    `#define MOSAIGOTCHI_${name}_COUNT ${chars.length}`,
    `static const uint16_t MOSAIGOTCHI_${name}_CODEPOINTS[MOSAIGOTCHI_${name}_COUNT] = {`,
  ];
  for (let i = 0; i < chars.length; i += 12) {
    const row = chars
      .slice(i, i + 12)
      .map((ch) => hex(ch.codePointAt(0) ?? 0, 4));
    lines.push("  " + row.join(", ") + ",");
  }
  lines.push("};");
  lines.push(
    `static const uint8_t MOSAIGOTCHI_${name}[MOSAIGOTCHI_${name}_COUNT][${rows}] = {`,
  );
  chars.forEach((ch, index) => {
    const data = glyphs[ch] ?? "";
    const bytes: string[] = [];
    for (let r = 0; r < rows; r++) {
      const digits = data.slice(r * hexPerRow, (r + 1) * hexPerRow);
      bytes.push(hex(parseInt(digits, 16) || 0, 2));
    }
    // A line comment: a glyph such as "/" cannot close it early.
    lines.push(`  {${bytes.join(", ")}}, // ${index}: '${ch}'`);
  });
  lines.push("};");
  return lines;
}

function spriteBlock(name: string, s: SpriteFrame): string[] {
  const id = `MOSAIGOTCHI_SPR_${name}`;
  const lines = [
    `#define ${id}_W ${s.w}`,
    `#define ${id}_H ${s.h}`,
    `static const uint8_t ${id}[${id}_W * ${id}_H] = {`,
  ];
  for (let y = 0; y < s.h; y++) {
    const row: string[] = [];
    for (let x = 0; x < s.w; x++)
      row.push(hex(s.data[y * s.w + x] ?? PX.Clear, 2));
    lines.push("  " + row.join(", ") + ",");
  }
  lines.push("};", "");
  return lines;
}

function group(
  prefix: string,
  sprites: Readonly<Record<string, SpriteFrame>>,
): string[] {
  return Object.entries(sprites).flatMap(([name, s]) =>
    spriteBlock(prefix + cName(name), s),
  );
}

/** The whole of sprites.h, ready for an ESP-IDF component's include dir. */
export function buildSpritesHeader(): string {
  return [
    "/*",
    " * sprites.h: palette, fonts and sprites of the Mosaigotchi pocket partner.",
    " * Written by the web simulator (src/hal/cExporter.ts) from the art in",
    " * src/engine/. Change the art there and download this file again.",
    " */",
    "#ifndef MOSAIGOTCHI_SPRITES_H",
    "#define MOSAIGOTCHI_SPRITES_H",
    "",
    "#include <stdint.h>",
    "",
    "/* The display is a square matrix of this many pixels a side. */",
    `#define MOSAIGOTCHI_SCREEN ${SCREEN}`,
    "",
    ...paletteBlock(),
    "",
    "/*",
    " * Sprite pixel codes. 0 to 15 are palette colours; the four slots take",
    " * the colour the pet's look gives them; CLEAR is not drawn.",
    " */",
    `#define MOSAIGOTCHI_PX_SKIN ${PX.Skin}`,
    `#define MOSAIGOTCHI_PX_HAIR ${PX.Hair}`,
    `#define MOSAIGOTCHI_PX_TOP ${PX.Top}`,
    `#define MOSAIGOTCHI_PX_LEGS ${PX.Legs}`,
    `#define MOSAIGOTCHI_PX_CLEAR ${PX.Clear}`,
    "",
    ...fontBlock(
      "FONT_BIG",
      BIG_GLYPHS,
      BIG_H,
      2,
      "5 x 7 font: 7 row bytes per glyph, the low 5 bits used.",
    ),
    "",
    ...fontBlock(
      "FONT_SMALL",
      SMALL_GLYPHS,
      SMALL_H,
      1,
      "3 x 5 font: 5 row bytes per glyph, the low 3 bits used.",
    ),
    "",
    "/* Sprites, row by row from the top left, one pixel code per byte. */",
    ...spriteBlock("HEAD", HEAD),
    ...group("FACE_", FACES),
    ...group("BODY_", BODIES),
    ...group("HAIR_", HAIR),
    ...spriteBlock("EARS", EARS),
    ...spriteBlock("BEARD", BEARD),
    ...spriteBlock("GLASSES", GLASSES),
    ...group("PROP_", PROPS),
    "#endif /* MOSAIGOTCHI_SPRITES_H */",
    "",
  ].join("\n");
}

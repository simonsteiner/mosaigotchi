// Writes the palette, the fonts and every sprite out as a C header, so the
// art drawn for the simulator is the art the firmware compiles in. Pure
// text in, text out: the page turns the string into a download. Which
// parts the pet has is listed in artIndex.ts.

import { HEAD_X, HEAD_Y, LAYER_H, LAYER_W } from "../engine/draw/pet.ts";
import {
  BIG_GLYPHS,
  BIG_H,
  SMALL_GLYPHS,
  SMALL_H,
  bigRows,
  boldRows,
  smallRows,
} from "../engine/font.ts";
import { EMOTES } from "../engine/emotes.ts";
import {
  DISPLAY_GLYPHS,
  DISPLAY_H,
  displayRows,
} from "../engine/fontDisplay.ts";
import {
  C,
  COLORS,
  DARKER,
  HAIR_COLORS,
  IRIS,
  PALE,
  SKIN,
  rgb565Of,
} from "../engine/palette.ts";
import { ARMS } from "../engine/parts/bodyPose.ts";
import * as HEAD from "../engine/parts/heads.ts";
import { GRIP, PROPS } from "../engine/props.ts";
import {
  PX,
  SCREEN,
  SLOT_BASE,
  SLOTS,
  type Part,
  type SpriteFrame,
} from "../engine/types.ts";
import { PARTS } from "./artIndex.ts";

function hex(value: number, digits: number): string {
  return "0x" + value.toString(16).toUpperCase().padStart(digits, "0");
}

/** "laptopRed" to "LAPTOP_RED". */
function cName(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
}

function paletteBlock(): string[] {
  const values: string[] = [];
  for (let i = 0; i < 32; i++) values.push(hex(rgb565Of(i), 4));
  const lines = [
    "/* The 32 colours as RGB565. Index 0 is pixel off. */",
    "static const uint16_t MOSAIGOTCHI_PALETTE_RGB565[32] = {",
  ];
  for (let i = 0; i < 32; i += 8) {
    lines.push("  " + values.slice(i, i + 8).join(", ") + ",");
  }
  lines.push("};", "", "/* The colours by name: indices into the palette. */");
  for (const [name, index] of Object.entries(C)) {
    lines.push(`#define MOSAIGOTCHI_COLOR_${cName(name)} ${index}`);
  }
  lines.push(
    "",
    "/* What a SHADE pixel turns the colour under it into: one step darker. */",
    "static const uint8_t MOSAIGOTCHI_DARKER[32] = {",
    "  " + DARKER.slice(0, 16).join(", ") + ",",
    "  " + DARKER.slice(16).join(", ") + ",",
    "};",
    "",
    "/* The sticker edge of a pet: the pale tone of its top (fur, leaves). */",
    "static const uint8_t MOSAIGOTCHI_PALE[32] = {",
    "  " + PALE.slice(0, 16).join(", ") + ",",
    "  " + PALE.slice(16).join(", ") + ",",
    "};",
  );
  return lines;
}

/** A table of the look's colours: an index per id, then the values. */
function table(
  name: string,
  rows: Readonly<Record<string, readonly number[]>>,
  per: number,
): string[] {
  const id = `MOSAIGOTCHI_${name}`;
  const ids = Object.keys(rows);
  const lines = [`#define ${id}_COUNT ${ids.length}`];
  ids.forEach((key, i) => lines.push(`#define ${id}_${cName(key)} ${i}`));
  const size = per === 1 ? `${id}_COUNT` : `${id}_COUNT * ${per}`;
  lines.push(`static const uint8_t ${id}[${size}] = {`);
  for (const key of ids) lines.push("  " + rows[key]!.join(", ") + ",");
  lines.push("};");
  return lines;
}

/** What turns a look's ids into the colours of its slot codes. */
function lookBlock(): string[] {
  const tones = Object.fromEntries(
    Object.entries(SKIN).map(([id, t]) => [id, [...t.ramp, t.line, t.blush]]),
  );
  const irises = Object.fromEntries(
    Object.entries(IRIS).map(([id, c]) => [id, [c]]),
  );
  return [
    "/*",
    " * The colours of a look, as palette indices, one row per id in the",
    " * order of the names. A ramp is rim light, fill, shade band: what the",
    " * three codes of a slot are drawn in. TONE: a skin tone's ramp, then",
    " * its feature line (PX_LINE) and its blush (PX_BLUSH). HAIR: hair,",
    " * fur and leaves. CLOTH: top, legs, accent (headwear) and gear. IRIS:",
    " * one colour (PX_IRIS). paintOf() in src/engine/palette.ts picks the",
    " * seven ramps of a look from these; the firmware ports it by hand, with",
    " * its rules for a brown on a brown skin (hairOn), for fur and leaves",
    " * (coatOf, leafOf, tuftOf, coatBlush) and for PX_PATCH: three steps",
    " * up the skin chain from a tone's fill, a coat's own rim light.",
    " */",
    ...table("TONE", tones, 5),
    ...table("HAIR", HAIR_COLORS, 3),
    ...table("CLOTH", COLORS, 3),
    ...table("IRIS", irises, 1),
    "",
    "/*",
    " * Where things are. A pet is stacked on a layer of LAYER_W x LAYER_H",
    " * with the top left corner of its head at (HEAD_X, HEAD_Y); every",
    " * part's DX and DY count from that corner. HEAD_C is the middle of",
    " * the face, MOUTH the mouth. ARM_*_HAND is the middle of the hand of",
    " * each arm drawing on the slim build, where a held prop's GX, GY go.",
    " */",
    `#define MOSAIGOTCHI_LAYER_W ${LAYER_W}`,
    `#define MOSAIGOTCHI_LAYER_H ${LAYER_H}`,
    `#define MOSAIGOTCHI_HEAD_X ${HEAD_X}`,
    `#define MOSAIGOTCHI_HEAD_Y ${HEAD_Y}`,
    `#define MOSAIGOTCHI_HEAD_W ${HEAD.HEAD_W}`,
    `#define MOSAIGOTCHI_HEAD_H ${HEAD.HEAD_H}`,
    `#define MOSAIGOTCHI_HEAD_CX ${HEAD.HEAD_CX}`,
    `#define MOSAIGOTCHI_HEAD_CY ${HEAD.HEAD_CY}`,
    `#define MOSAIGOTCHI_MOUTH_X ${HEAD.MOUTH_X}`,
    `#define MOSAIGOTCHI_MOUTH_Y ${HEAD.MOUTH_Y}`,
    ...Object.entries(ARMS).flatMap(([id, arm]) => [
      `#define MOSAIGOTCHI_ARM_${cName(id)}_HAND_X ${arm.hand.x}`,
      `#define MOSAIGOTCHI_ARM_${cName(id)}_HAND_Y ${arm.hand.y}`,
    ]),
  ];
}

/** One glyph per line: its rows as bytes, most significant bit left. */
function fontBlock(
  name: string,
  chars: readonly string[],
  rowsOf: (ch: string) => readonly number[],
  rows: number,
  note: string,
): string[] {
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
    const data = rowsOf(ch);
    const bytes: string[] = [];
    for (let r = 0; r < rows; r++) bytes.push(hex((data[r] ?? 0) & 0xff, 2));
    // A line comment: a glyph such as "/" cannot close it early.
    lines.push(`  {${bytes.join(", ")}}, // ${index}: '${ch}'`);
  });
  lines.push("};");
  return lines;
}

/** A sprite's size, its offsets when it has any, and its pixels. */
function spriteBlock(
  name: string,
  s: SpriteFrame | Part,
  grip?: readonly [number, number],
): string[] {
  const id = `MOSAIGOTCHI_SPR_${name}`;
  const lines = [`#define ${id}_W ${s.w}`, `#define ${id}_H ${s.h}`];
  if ("x" in s) {
    // Offsets may be negative: a part can reach left of or above the head.
    lines.push(`#define ${id}_DX (${s.x})`, `#define ${id}_DY (${s.y})`);
  }
  if (grip) {
    lines.push(`#define ${id}_GX ${grip[0]}`, `#define ${id}_GY ${grip[1]}`);
  }
  lines.push(`static const uint8_t ${id}[${id}_W * ${id}_H] = {`);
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
  grips: Readonly<Record<string, readonly [number, number] | undefined>> = {},
): string[] {
  return Object.entries(sprites).flatMap(([name, s]) =>
    spriteBlock(prefix + cName(name), s, grips[name]),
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
    " * Sprite pixel codes. 0 to 31 are palette colours. Each of the seven",
    " * slots takes three codes from its base (rim light, fill, shade band)",
    " * in the colours the pet's look gives it. LINE, BLUSH, IRIS and PATCH",
    " * are single colours of the look; SHADE darkens the pixel under it",
    " * through MOSAIGOTCHI_DARKER; CLEAR is not drawn.",
    " */",
    ...SLOTS.map(
      (slot, i) =>
        `#define MOSAIGOTCHI_PX_${slot.toUpperCase()} ${SLOT_BASE + i * 3}`,
    ),
    `#define MOSAIGOTCHI_PX_LINE ${PX.Line}`,
    `#define MOSAIGOTCHI_PX_BLUSH ${PX.Blush}`,
    `#define MOSAIGOTCHI_PX_IRIS ${PX.Iris}`,
    `#define MOSAIGOTCHI_PX_SHADE ${PX.Shade}`,
    `#define MOSAIGOTCHI_PX_PATCH ${PX.Patch}`,
    `#define MOSAIGOTCHI_PX_CLEAR ${PX.Clear}`,
    "",
    ...lookBlock(),
    "",
    ...fontBlock(
      "FONT_BIG",
      Object.keys(BIG_GLYPHS),
      bigRows,
      BIG_H,
      "5 x 7 font: 7 row bytes per glyph, the low 5 bits used.",
    ),
    "",
    ...fontBlock(
      "FONT_BOLD",
      Object.keys(BIG_GLYPHS),
      boldRows,
      BIG_H,
      "The 5 x 7 font with strokes two wide: the low 6 bits used.",
    ),
    "",
    ...fontBlock(
      "FONT_SMALL",
      Object.keys(SMALL_GLYPHS),
      smallRows,
      SMALL_H,
      "3 x 5 font: 5 row bytes per glyph, the low 3 bits used.",
    ),
    "",
    ...fontBlock(
      "FONT_DISPLAY",
      Object.keys(DISPLAY_GLYPHS),
      displayRows,
      DISPLAY_H,
      `8 x ${DISPLAY_H} display font: ${DISPLAY_H} row bytes per glyph.`,
    ),
    "",
    "/*",
    " * Sprites, row by row from the top left, one pixel code per byte.",
    " * PART: a part of the pet. DX and DY say where its top left corner",
    " * sits from the top left corner of the head. A PART_BIG_ is the",
    " * double size drawing of a face part for the close-up; its offsets",
    " * count from the corner of the doubled head. Only drawn parts are",
    " * here: the arm of the other side, an outfit cut to a build or a pot",
    " * and a cat's fur are made from them at load, by the transforms of",
    " * src/engine/parts/bodyOps.ts, which the firmware ports with the",
    " * tables of parts/bodies.ts and parts/heads.ts.",
    " * PROP: a thing on the stage. GX and GY, where it has them, are the",
    " * pixel of the sprite that lands on the pet's hand.",
    " * EMOTE: a small shape that floats beside the pet, and the icons.",
    " */",
    ...Object.entries(PARTS).flatMap(([name, p]) =>
      spriteBlock("PART_" + name, p),
    ),
    ...group("PROP_", PROPS, GRIP),
    ...group("EMOTE_", EMOTES),
    "#endif /* MOSAIGOTCHI_SPRITES_H */",
    "",
  ].join("\n");
}

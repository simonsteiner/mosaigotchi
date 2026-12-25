// The two bitmap fonts and the text helpers built on them: the tables are
// well formed, wrapping never draws past the screen edge, and a typed name
// only ever holds characters the screen can show.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BIG_GLYPHS,
  BIG_H,
  BIG_W,
  SMALL_GLYPHS,
  SMALL_H,
  SMALL_W,
  bigRows,
  hasGlyph,
  smallRows,
  textWidth,
  wrap,
} from "./font.ts";
import { EXAMPLES, NAME_MAX, cleanName } from "./looks.ts";

test("both fonts cover the same characters", () => {
  assert.deepEqual(
    Object.keys(BIG_GLYPHS).sort(),
    Object.keys(SMALL_GLYPHS).sort(),
  );
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789 .,!?'-:%+/()") {
    assert.ok(hasGlyph(ch), `no glyph for "${ch}"`);
  }
  assert.equal(hasGlyph("a"), false);
  assert.equal(hasGlyph("_"), false);
});

test("every big glyph is seven rows of five bits", () => {
  for (const [ch, hex] of Object.entries(BIG_GLYPHS)) {
    assert.match(hex, /^[0-9A-F]{14}$/, `glyph "${ch}"`);
    const rows = bigRows(ch);
    assert.equal(rows.length, BIG_H);
    for (const bits of rows) assert.ok(bits < 1 << BIG_W, `glyph "${ch}"`);
  }
});

test("every small glyph is five rows of three bits", () => {
  for (const [ch, digits] of Object.entries(SMALL_GLYPHS)) {
    assert.match(digits, /^[0-7]{5}$/, `glyph "${ch}"`);
    const rows = smallRows(ch);
    assert.equal(rows.length, SMALL_H);
    for (const bits of rows) assert.ok(bits < 1 << SMALL_W, `glyph "${ch}"`);
  }
});

test("only the space is blank, and no two letters look alike", () => {
  for (const table of [BIG_GLYPHS, SMALL_GLYPHS]) {
    const seen = new Map<string, string>();
    for (const [ch, rows] of Object.entries(table)) {
      if (ch !== " ")
        assert.notEqual(Number("0x" + rows), 0, `"${ch}" is blank`);
      // Three by five leaves no room to tell a zero from an O.
      if (!/[A-ZÄÖÜ]/.test(ch)) continue;
      assert.equal(seen.get(rows), undefined, `"${ch}" repeats another glyph`);
      seen.set(rows, ch);
    }
  }
});

test("a character without a glyph draws as a question mark", () => {
  assert.deepEqual(bigRows("€"), bigRows("?"));
  assert.deepEqual(smallRows("€"), smallRows("?"));
});

test("textWidth counts glyphs and the gaps between them", () => {
  assert.equal(textWidth("", SMALL_W), 0);
  assert.equal(textWidth("A", SMALL_W), 3);
  assert.equal(textWidth("ABCDEFGHIJKL", SMALL_W), 47);
  assert.equal(textWidth("ABCDEFGH", BIG_W), 47);
  assert.equal(textWidth("BÄRLI", BIG_W), 29);
});

test("wrap fills each line greedily", () => {
  assert.deepEqual(wrap("MIRA IS OK-ISH", 12), ["MIRA IS", "OK-ISH"]);
  assert.deepEqual(wrap("WE SHOULD HANG OUT", 12), ["WE SHOULD", "HANG OUT"]);
  assert.deepEqual(wrap("A BC DEF", 8), ["A BC DEF"]);
  assert.deepEqual(wrap("SOUP IS JUST WET SALAD", 8), [
    "SOUP IS",
    "JUST WET",
    "SALAD",
  ]);
});

test("wrap cuts a word longer than a line instead of overflowing", () => {
  assert.deepEqual(wrap("OVERTHINKING", 8), ["OVERTHIN", "KING"]);
  assert.deepEqual(wrap("A ABCDEFGHIJKLMNOPQ B", 8), [
    "A",
    "ABCDEFGH",
    "IJKLMNOP",
    "Q B",
  ]);
  for (const line of wrap("ÄÖÜÄÖÜÄÖÜÄÖÜÄ X", 12)) {
    assert.ok([...line].length <= 12);
  }
});

test("wrap ignores empty input and extra spaces", () => {
  assert.deepEqual(wrap("", 12), []);
  assert.deepEqual(wrap("   ", 12), []);
  assert.deepEqual(wrap("A   B", 12), ["A B"]);
});

test("cleanName keeps only what the screen can show", () => {
  assert.equal(cleanName("mira"), "MIRA");
  assert.equal(cleanName("  bärli  "), "BÄRLI");
  assert.equal(cleanName("öl-über"), "ÖL-ÜBER");
  assert.equal(cleanName("Zoë_😀#9"), "ZO9");
  assert.equal(cleanName("<b>~x~</b>"), "BX/B");
  assert.equal(cleanName("straße"), "STRASSE");
  assert.equal(cleanName(""), "");
  assert.equal(cleanName(" _ # "), "");
});

test("cleanName caps the name at eight characters, without a stray space", () => {
  assert.equal(cleanName("schnuggibär"), "SCHNUGGI");
  assert.equal(cleanName("abcdefg hij"), "ABCDEFG");
  assert.equal([...cleanName("ÄÖÜÄÖÜÄÖÜÄÖÜ")].length, NAME_MAX);
});

test("every example pet has a name its own screen can show", () => {
  assert.ok(EXAMPLES.length >= 3);
  for (const e of EXAMPLES) {
    assert.equal(cleanName(e.name), e.name, e.id);
    assert.ok(e.blurb.length > 0);
  }
  assert.equal(new Set(EXAMPLES.map((e) => e.id)).size, EXAMPLES.length);
});

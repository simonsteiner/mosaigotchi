// The display font: 8 x 12, for the big words of a text card and the menu.
// Every glyph is drawn on one grid with strokes two pixels thick: stems on
// columns 0-1 and 6-7, bars on rows 0-1, 5-6 and 10-11. It covers the same
// characters as the two fonts in font.ts. The glyphs are typed as ASCII
// art, eight to a block; the line above a block names them.

export const DISPLAY_W = 8;
export const DISPLAY_H = 12;
/** Rows from the top of one line of display text to the top of the next. */
export const DISPLAY_STEP = 15;
/** The widest line a card can set in this font, in characters. */
export const DISPLAY_COLS = 8;

const SHEETS: readonly (readonly [string, string])[] = [
  [
    "ABCDEFGH",
    `
    ..XXXX.. XXXXXXX. .XXXXXX. XXXXXX.. XXXXXXXX XXXXXXXX .XXXXXX. XX....XX
    .XXXXXX. XXXXXXXX XXXXXXXX XXXXXXX. XXXXXXXX XXXXXXXX XXXXXXXX XX....XX
    XX....XX XX....XX XX....XX XX...XXX XX...... XX...... XX....XX XX....XX
    XX....XX XX....XX XX...... XX....XX XX...... XX...... XX...... XX....XX
    XX....XX XX....XX XX...... XX....XX XX...... XX...... XX...... XX....XX
    XXXXXXXX XXXXXXX. XX...... XX....XX XXXXXX.. XXXXXX.. XX..XXXX XXXXXXXX
    XXXXXXXX XXXXXXX. XX...... XX....XX XXXXXX.. XXXXXX.. XX..XXXX XXXXXXXX
    XX....XX XX....XX XX...... XX....XX XX...... XX...... XX....XX XX....XX
    XX....XX XX....XX XX...... XX....XX XX...... XX...... XX....XX XX....XX
    XX....XX XX....XX XX....XX XX...XXX XX...... XX...... XX....XX XX....XX
    XX....XX XXXXXXXX XXXXXXXX XXXXXXX. XXXXXXXX XX...... XXXXXXXX XX....XX
    XX....XX XXXXXXX. .XXXXXX. XXXXXX.. XXXXXXXX XX...... .XXXXXX. XX....XX
    `,
  ],
  [
    "IJKLMNOP",
    `
    .XXXXXX. ...XXXXX XX....XX XX...... XX....XX XX....XX .XXXXXX. XXXXXXX.
    .XXXXXX. ...XXXXX XX...XXX XX...... XXX..XXX XX....XX XXXXXXXX XXXXXXXX
    ...XX... ......XX XX..XXX. XX...... XXXXXXXX XXXX..XX XX....XX XX....XX
    ...XX... ......XX XX.XXX.. XX...... XX.XX.XX XXXX..XX XX....XX XX....XX
    ...XX... ......XX XXXXX... XX...... XX.XX.XX XXXX..XX XX....XX XX....XX
    ...XX... ......XX XXXX.... XX...... XX.XX.XX XX.XX.XX XX....XX XXXXXXXX
    ...XX... ......XX XXXX.... XX...... XX....XX XX.XX.XX XX....XX XXXXXXX.
    ...XX... ......XX XXXXX... XX...... XX....XX XX..XXXX XX....XX XX......
    ...XX... XX....XX XX.XXX.. XX...... XX....XX XX..XXXX XX....XX XX......
    ...XX... XX....XX XX..XXX. XX...... XX....XX XX..XXXX XX....XX XX......
    .XXXXXX. XXXXXXXX XX...XXX XXXXXXXX XX....XX XX....XX XXXXXXXX XX......
    .XXXXXX. .XXXXXX. XX....XX XXXXXXXX XX....XX XX....XX .XXXXXX. XX......
    `,
  ],
  [
    "QRSTUVWX",
    `
    .XXXXXX. XXXXXXX. .XXXXXX. XXXXXXXX XX....XX XX....XX XX....XX XX....XX
    XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX XX....XX XX....XX XX....XX XX....XX
    XX....XX XX....XX XX....XX ...XX... XX....XX XX....XX XX....XX .XX..XX.
    XX....XX XX....XX XX...... ...XX... XX....XX XX....XX XX....XX .XX..XX.
    XX....XX XX....XX XXX..... ...XX... XX....XX XX....XX XX....XX ..XXXX..
    XX....XX XXXXXXXX .XXXXX.. ...XX... XX....XX XX....XX XX.XX.XX ...XX...
    XX....XX XXXXXXX. ..XXXXX. ...XX... XX....XX .XX..XX. XX.XX.XX ...XX...
    XX....XX XX.XXX.. .....XXX ...XX... XX....XX .XX..XX. XX.XX.XX ..XXXX..
    XX.XX.XX XX..XXX. ......XX ...XX... XX....XX .XX..XX. XX.XX.XX .XX..XX.
    XX..XXXX XX...XXX XX....XX ...XX... XX....XX ..XXXX.. XXXXXXXX .XX..XX.
    XXXXXXX. XX....XX XXXXXXXX ...XX... XXXXXXXX ..XXXX.. XXX..XXX XX....XX
    .XXXX.XX XX....XX .XXXXXX. ...XX... .XXXXXX. ...XX... XX....XX XX....XX
    `,
  ],
  [
    "YZÄÖÜ012",
    `
    XX....XX XXXXXXXX .XX..XX. .XX..XX. .XX..XX. .XXXXXX. ...XX... .XXXXXX.
    XX....XX XXXXXXXX .XX..XX. .XX..XX. .XX..XX. XXXXXXXX ..XXX... XXXXXXXX
    XX....XX ......XX ........ ........ ........ XX....XX .XXXX... XX....XX
    .XX..XX. .....XXX ..XXXX.. .XXXXXX. XX....XX XX...XXX .XXXX... ......XX
    .XX..XX. ....XXX. .XXXXXX. XXXXXXXX XX....XX XX..XXXX ...XX... ......XX
    ..XXXX.. ...XXX.. XX....XX XX....XX XX....XX XX.XX.XX ...XX... .....XXX
    ...XX... ..XXX... XX....XX XX....XX XX....XX XX.XX.XX ...XX... ...XXXX.
    ...XX... .XXX.... XXXXXXXX XX....XX XX....XX XXXX..XX ...XX... .XXXX...
    ...XX... XXX..... XXXXXXXX XX....XX XX....XX XXX...XX ...XX... XXX.....
    ...XX... XX...... XX....XX XX....XX XX....XX XX....XX ...XX... XX......
    ...XX... XXXXXXXX XX....XX XXXXXXXX XXXXXXXX XXXXXXXX .XXXXXX. XXXXXXXX
    ...XX... XXXXXXXX XX....XX .XXXXXX. .XXXXXX. .XXXXXX. .XXXXXX. XXXXXXXX
    `,
  ],
  [
    "3456789?",
    `
    .XXXXXX. ....XXX. XXXXXXXX .XXXXXX. XXXXXXXX .XXXXXX. .XXXXXX. .XXXXXX.
    XXXXXXXX ...XXXX. XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX XXXXXXXX
    XX....XX ..XXXXX. XX...... XX....XX ......XX XX....XX XX....XX XX....XX
    ......XX .XXX.XX. XX...... XX...... ......XX XX....XX XX....XX ......XX
    ......XX XXX..XX. XXXXXXX. XX...... .....XX. XX....XX XX....XX .....XXX
    ..XXXXX. XX...XX. XXXXXXXX XXXXXXX. .....XX. .XXXXXX. XXXXXXXX ....XXX.
    ..XXXXX. XXXXXXXX ......XX XXXXXXXX ....XX.. .XXXXXX. .XXXXXXX ...XXX..
    ......XX XXXXXXXX ......XX XX....XX ....XX.. XX....XX ......XX ...XX...
    ......XX .....XX. ......XX XX....XX ...XX... XX....XX ......XX ........
    XX....XX .....XX. XX....XX XX....XX ...XX... XX....XX XX....XX ........
    XXXXXXXX .....XX. XXXXXXXX XXXXXXXX ...XX... XXXXXXXX XXXXXXXX ...XX...
    .XXXXXX. .....XX. .XXXXXX. .XXXXXX. ...XX... .XXXXXX. .XXXXXX. ...XX...
    `,
  ],
  [
    " .,!'-:%",
    `
    ........ ........ ........ ...XX... ...XX... ........ ........ .XX...XX
    ........ ........ ........ ...XX... ...XX... ........ ........ X..X.XX.
    ........ ........ ........ ...XX... ...XX... ........ ...XX... X..X.XX.
    ........ ........ ........ ...XX... ..XX.... ........ ...XX... .XX.XX..
    ........ ........ ........ ...XX... ........ ........ ...XX... ...XX...
    ........ ........ ........ ...XX... ........ .XXXXXX. ........ ...XX...
    ........ ........ ........ ...XX... ........ .XXXXXX. ........ ..XX....
    ........ ........ ........ ...XX... ........ ........ ........ ..XX.XX.
    ........ ........ .XX..... ........ ........ ........ ...XX... .XX.X..X
    ........ .XX..... .XX..... ........ ........ ........ ...XX... .XX.X..X
    ........ .XX..... .XX..... ...XX... ........ ........ ...XX... XX...XX.
    ........ .XX..... XX...... ...XX... ........ ........ ........ ........
    `,
  ],
  [
    "+/()<>~",
    `
    ........ ......XX ....XX.. ..XX.... ........ ........ ........
    ........ ......XX ...XX... ...XX... .....XX. .XX..... ........
    ...XX... .....XX. ..XX.... ....XX.. ....XX.. ..XX.... .XX..XX.
    ...XX... .....XX. ..XX.... ....XX.. ...XX... ...XX... XXXXXXXX
    ...XX... ....XX.. ..XX.... ....XX.. ..XX.... ....XX.. XXXXXXXX
    XXXXXXXX ....XX.. ..XX.... ....XX.. .XX..... .....XX. XXXXXXXX
    XXXXXXXX ...XX... ..XX.... ....XX.. .XX..... .....XX. XXXXXXXX
    ...XX... ...XX... ..XX.... ....XX.. ..XX.... ....XX.. .XXXXXX.
    ...XX... ..XX.... ..XX.... ....XX.. ...XX... ...XX... ..XXXX..
    ...XX... ..XX.... ..XX.... ....XX.. ....XX.. ..XX.... ...XX...
    ........ .XX..... ...XX... ...XX... .....XX. .XX..... ........
    ........ .XX..... ....XX.. ..XX.... ........ ........ ........
    `,
  ],
];

/** One row bitmask per glyph row, most significant bit on the left. */
function parse(): Record<string, readonly number[]> {
  const out: Record<string, number[]> = {};
  for (const [names, art] of SHEETS) {
    const chars = [...names];
    const lines = art
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    lines.forEach((line) => {
      line.split(/\s+/).forEach((cell, i) => {
        const ch = chars[i];
        if (ch === undefined) return;
        let bits = 0;
        for (const px of cell) bits = (bits << 1) | (px === "X" ? 1 : 0);
        (out[ch] ??= []).push(bits);
      });
    });
  }
  return out;
}

export const DISPLAY_GLYPHS: Readonly<Record<string, readonly number[]>> =
  parse();

/** Row bitmasks of a glyph; "?" stands in for a character without one. */
export function displayRows(ch: string): readonly number[] {
  return DISPLAY_GLYPHS[ch] ?? DISPLAY_GLYPHS["?"] ?? [];
}

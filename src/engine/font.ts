// The two bitmap fonts of running text. BIG is 5 x 7, the caption font: 12
// characters fit a line of the 80 pixel screen with 4 pixels to spare on
// each side. SMALL is 3 x 5 (20 per line), for fine print. Each glyph is
// one hex byte per row for BIG and one hex digit per row for SMALL, most
// significant bit on the left. "~" is a heart. Bold text is BIG with
// strokes two wide (boldRows). The 8 x 12 display font of the text cards
// covers the same characters; it is in fontDisplay.ts.

/** Characters of the 5 x 7 font that go on one line of the screen. */
export const LINE_COLS = 12;

export const BIG_W = 5;
export const BIG_H = 7;
export const SMALL_W = 3;
export const SMALL_H = 5;

export const BIG_GLYPHS: Readonly<Record<string, string>> = {
  A: "0E11111F111111",
  B: "1E11111E11111E",
  C: "0E11101010110E",
  D: "1E11111111111E",
  E: "1F10101E10101F",
  F: "1F10101E101010",
  G: "0E11101711110F",
  H: "1111111F111111",
  I: "0E04040404040E",
  J: "0702020202120C",
  K: "11121418141211",
  L: "1010101010101F",
  M: "111B1515111111",
  N: "11111915131111",
  O: "0E11111111110E",
  P: "1E11111E101010",
  Q: "0E11111115120D",
  R: "1E11111E141211",
  S: "0F10100E01011E",
  T: "1F040404040404",
  U: "1111111111110E",
  V: "11111111110A04",
  W: "1111111515150A",
  X: "11110A040A1111",
  Y: "1111110A040404",
  Z: "1F01020408101F",
  Ä: "0A000E111F1111",
  Ö: "0A000E1111110E",
  Ü: "0A00111111110E",
  "0": "0E11131519110E",
  "1": "040C040404040E",
  "2": "0E11010204081F",
  "3": "1F02040201110E",
  "4": "02060A121F0202",
  "5": "1F101E0101110E",
  "6": "0608101E11110E",
  "7": "1F010204080808",
  "8": "0E11110E11110E",
  "9": "0E11110F01020C",
  " ": "00000000000000",
  ".": "00000000000C0C",
  ",": "000000000C0408",
  "!": "04040404040004",
  "?": "0E110102040004",
  "'": "04040800000000",
  "-": "0000001F000000",
  ":": "000C0C000C0C00",
  "%": "18190204081303",
  "+": "0004041F040400",
  "/": "00010204081000",
  "(": "02040808080402",
  ")": "08040202020408",
  "<": "02040810080402",
  ">": "08040201020408",
  "~": "000A1F1F0E0400",
};

export const SMALL_GLYPHS: Readonly<Record<string, string>> = {
  A: "25755",
  B: "65656",
  C: "34443",
  D: "65556",
  E: "74647",
  F: "74644",
  G: "34553",
  H: "55755",
  I: "72227",
  J: "11152",
  K: "55655",
  L: "44447",
  M: "57755",
  N: "65555",
  O: "75557",
  P: "65644",
  Q: "25573",
  R: "65655",
  S: "34216",
  T: "72222",
  U: "55557",
  V: "55522",
  W: "55775",
  X: "55255",
  Y: "55222",
  Z: "71247",
  Ä: "52575",
  Ö: "50757",
  Ü: "50557",
  "0": "25552",
  "1": "26227",
  "2": "61247",
  "3": "61216",
  "4": "55711",
  "5": "74616",
  "6": "34757",
  "7": "71222",
  "8": "75757",
  "9": "75716",
  " ": "00000",
  ".": "00002",
  ",": "00024",
  "!": "22202",
  "?": "61202",
  "'": "22000",
  "-": "00700",
  ":": "02020",
  "%": "51245",
  "+": "02720",
  "/": "11244",
  "(": "12221",
  ")": "42224",
  "<": "12421",
  ">": "42124",
  "~": "05772",
};

/** Row bitmasks of a glyph; "?" stands in for a character without one. */
export function bigRows(ch: string): number[] {
  const hex = BIG_GLYPHS[ch] ?? BIG_GLYPHS["?"] ?? "";
  const rows: number[] = [];
  for (let i = 0; i < BIG_H; i++) {
    rows.push(parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0);
  }
  return rows;
}

export function smallRows(ch: string): number[] {
  const hex = SMALL_GLYPHS[ch] ?? SMALL_GLYPHS["?"] ?? "";
  const rows: number[] = [];
  for (let i = 0; i < SMALL_H; i++) {
    rows.push(parseInt(hex.charAt(i), 16) || 0);
  }
  return rows;
}

/** Columns of a bold glyph: the 5 x 7 glyph with strokes two wide. */
export const BOLD_W = BIG_W + 1;

/**
 * Bold glyphs drawn by hand, six bits a row: the ones whose counters or
 * dots close up when the normal glyph is simply drawn twice.
 */
export const BOLD_GLYPHS: Readonly<Record<string, string>> = {
  M: "333F3F33333333",
  W: "333333333F3F12",
  Ä: "33001E333F3333",
  Ö: "33001E3333331E",
  Ü: "3300333333331E",
};

/**
 * Row bitmasks of a bold glyph, BOLD_W bits wide: the hand-drawn one, or
 * the normal glyph laid over itself one column to the right.
 */
export function boldRows(ch: string): number[] {
  const hex = BOLD_GLYPHS[ch];
  if (!hex) return bigRows(ch).map((bits) => (bits << 1) | bits);
  const rows: number[] = [];
  for (let i = 0; i < BIG_H; i++) {
    rows.push(parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0);
  }
  return rows;
}

/** True when both fonts can draw the character. */
export function hasGlyph(ch: string): boolean {
  return ch in BIG_GLYPHS && ch in SMALL_GLYPHS;
}

/** Pixel width of a string: glyphs plus one pixel between them. */
export function textWidth(text: string, glyphW: number): number {
  const n = [...text].length;
  return n === 0 ? 0 : n * (glyphW + 1) - 1;
}

/**
 * Greedy word wrap to lines of at most `max` characters. A word longer
 * than a line is split with a hyphen, so nothing is ever drawn past the
 * screen edge and a split still reads as one word.
 */
export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const raw of text.split(" ")) {
    let word = raw;
    while ([...word].length > max) {
      if (line) {
        lines.push(line);
        line = "";
      }
      const chars = [...word];
      const cut = max > 1 ? max - 1 : 1;
      lines.push(chars.slice(0, cut).join("") + (max > 1 ? "-" : ""));
      word = chars.slice(cut).join("");
    }
    if (!word) continue;
    const joined = line ? line + " " + word : word;
    if ([...joined].length <= max) {
      line = joined;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

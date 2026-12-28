// The screen is 80 pixels wide: 12 characters of the 5 x 7 font with a
// margin, 8 of the display font, so every line of dialogue has a budget.
// These checks run each script with the longest name the owner can type and
// every row it can play (variants and specials), and fail when a line would not fit the place the scene
// draws it in, uses a character the fonts lack, or points at a state that
// has no script.

import assert from "node:assert/strict";
import { test } from "node:test";

import { ADOPT_PROMPT, FEED_LINES, MOODS, SCRIPTS } from "./dialogue.ts";
import { GAGS, MENU } from "./activities/index.ts";
import { ACTIVITIES } from "./activities/index.ts";
import { captionLines } from "./draw/hud.ts";
import { hasGlyph, wrap } from "./font.ts";
import { HICCUP_LINE } from "./gags.ts";
import { NAME_MAX, cleanName } from "./looks.ts";
import {
  createModel,
  fill,
  formatAway,
  setCaption,
  variantRows,
} from "./model.ts";
import { PROPS } from "./props.ts";
import { REACTION_MS } from "./tuning.ts";
import {
  PetState,
  type PetModel,
  type PetStateId,
  type Script,
} from "./types.ts";

const LONG_NAME = "SCHNUGGI";
/** Characters per line of a caption or a sub. */
const SMALL_COLS = 12;
/** Characters of the longest word on a headline card, or of a menu label. */
const BIG_COLS = 8;
/** Characters per line of a speech bubble, and the lines one holds. */
const BUBBLE_COLS = 9;
const BUBBLE_LINES = 3;

const STATES = Object.values(PetState);
const entries = Object.entries(SCRIPTS) as [PetStateId, Script][];

/**
 * A pet with the longest name and the widest numbers, in `state`, playing
 * variant row `variant` or, when given, the special `special`.
 */
function petIn(state: PetStateId, variant: number, special = -1): PetModel {
  const m = createModel();
  m.name = LONG_NAME;
  m.state = state;
  m.variant = variant;
  m.special = special;
  m.battery = 100;
  m.awayMs = 89 * 60 * 1000;
  return m;
}

/** Calls `check` once per row every script can play. */
function eachRun(
  check: (state: PetStateId, script: Script, m: PetModel) => void,
) {
  for (const [state, script] of entries) {
    const rows = Math.max(1, variantRows(petIn(state, 0), state).length);
    for (let v = 0; v < rows; v++) check(state, script, petIn(state, v));
    const specials = script.specials?.length ?? 0;
    for (let s = 0; s < specials; s++) check(state, script, petIn(state, 0, s));
  }
}

function assertGlyphs(text: string, where: string): void {
  for (const ch of text) {
    assert.ok(hasGlyph(ch), `${where}: no glyph for "${ch}" in "${text}"`);
  }
}

/**
 * A caption as the scenes draw it: two lines at most. One that opens with
 * the name gives the name a line of its own, so the rest has to fit one.
 */
function assertCaption(line: string, where: string, m: PetModel): void {
  setCaption(m, line);
  const text = m.stage.caption;
  assertGlyphs(text, where);
  const lines = captionLines(m);
  assert.ok(lines <= 2, `${where}: caption "${text}" needs ${lines} lines`);
  for (const word of text.split(" ")) {
    assert.ok(
      [...word].length <= SMALL_COLS,
      `${where}: "${word}" would be cut`,
    );
  }
}

/** What a pet says on a visit: it has to fit a speech bubble. */
function assertBubble(text: string, where: string): void {
  assertGlyphs(text, where);
  const lines = wrap(text, BUBBLE_COLS).length;
  assert.ok(lines <= BUBBLE_LINES, `${where}: "${text}" needs ${lines} lines`);
  for (const word of text.split(" ")) {
    assert.ok(
      [...word].length <= BUBBLE_COLS,
      `${where}: "${word}" would be cut`,
    );
  }
}

function assertSub(text: string, where: string): void {
  assertGlyphs(text, where);
  assert.ok(
    [...text].length <= SMALL_COLS,
    `${where}: sub "${text}" is over 12`,
  );
}

/** "A|B": A in the big font when its words allow, B below in the small one. */
function assertCard(text: string, where: string): void {
  const [head = "", foot = ""] = text.split("|");
  assertGlyphs(head + foot, where);
  const footLines = wrap(foot, SMALL_COLS).length;
  const fitsBig = head.split(" ").every((w) => [...w].length <= BIG_COLS);
  if (fitsBig) {
    const lines = wrap(head, BIG_COLS).length;
    assert.ok(lines <= 4, `${where}: card "${head}" needs ${lines} big lines`);
    assert.ok(
      footLines <= 2,
      `${where}: card foot "${foot}" needs ${footLines} lines`,
    );
  } else {
    const lines = wrap(head, SMALL_COLS).length + footLines;
    assert.ok(
      lines <= 6,
      `${where}: card "${text}" needs ${lines} small lines`,
    );
  }
}

test("the longest name is as long as a name can get", () => {
  assert.equal(LONG_NAME.length, NAME_MAX);
  assert.equal(cleanName(LONG_NAME), LONG_NAME);
});

test("every state has a script", () => {
  for (const state of STATES) assert.ok(SCRIPTS[state], state);
  assert.equal(entries.length, STATES.length);
});

test("captions fit two lines of 12 with the longest name", () => {
  eachRun((state, script, m) => {
    for (const b of script.beats) {
      if (b.caption !== undefined) assertCaption(b.caption, state, m);
    }
  });
});

test("a caption that opens with the name puts the name on its own line", () => {
  const m = petIn(PetState.Idle, 0);
  const lines = (line: string): number => {
    setCaption(m, line);
    return captionLines(m);
  };
  assert.equal(lines("{N} IS COPING"), 2);
  assert.equal(lines("{N} FEELS UNSEEN"), 2);
  assert.equal(lines("{N} IS NOT A MORNING PET"), 3);
  assert.equal(lines("HI {N}"), 1);
  assert.equal(lines(""), 0);
});

test("a name that is also a caption's first word is not taken for one", () => {
  // The caption says whether it opens with the name; nobody guesses from
  // the text. PAT is a fine name for a pet that gets "PAT PAT PAT".
  const m = petIn(PetState.Pat, 0);
  m.name = "PAT";
  setCaption(m, "PAT PAT PAT");
  assert.equal(m.stage.named, false);
  assert.equal(captionLines(m), 1);
  setCaption(m, "{N} WAS PATTED");
  assert.equal(m.stage.named, true);
  assert.equal(captionLines(m), 2);
});

test("a question above the buttons fits one line", () => {
  // The bust under it starts right below; a second line would cost a tall
  // hat its tip.
  for (const [state, script] of entries) {
    if (!script.choice) continue;
    for (const b of script.beats) {
      if (b.caption === undefined) continue;
      const m = petIn(state, 0);
      setCaption(m, b.caption);
      assert.equal(captionLines(m), 1, `${state}: "${b.caption}"`);
    }
  }
});

test("what the pets say on a visit fits a speech bubble", () => {
  const script = SCRIPTS[PetState.Visit];
  const rows = script.variants?.length ?? 0;
  assert.ok(rows >= 3, "the visit has more than one conversation");
  for (let v = 0; v < rows; v++) {
    const m = petIn(PetState.Visit, v);
    for (const b of script.beats) {
      if (b.caption === undefined) continue;
      assertBubble(fill(b.caption, m), `visit, row ${v}`);
    }
  }
});

test("subs fit one line of 12", () => {
  eachRun((state, script, m) => {
    for (const b of script.beats) {
      if (b.sub !== undefined) assertSub(fill(b.sub, m), state);
    }
  });
});

test("text cards fit the screen", () => {
  eachRun((state, script, m) => {
    for (const b of script.beats) {
      if (b.big !== undefined) assertCard(fill(b.big, m), state);
    }
  });
  // The longest take the owner can type (persist.ts caps it at 40).
  assertCard("WWWWWWWWW WWWWWWWWW WWWWWWWWW WWWWWWWWWW", "a 40 letter take");
});

test("no placeholder is left unfilled, and nothing spoken is empty", () => {
  eachRun((state, script, m) => {
    for (const b of script.beats) {
      for (const text of [b.caption, b.sub, b.big, b.say]) {
        // An empty card takes down the one that is up (see below).
        if (text === undefined || (text === "" && b.big === "")) continue;
        const filled = fill(text, m);
        assert.ok(
          filled.trim().length > 0,
          `${state}: "${text}" fills to nothing`,
        );
        assert.ok(
          !/[{}]/.test(filled),
          `${state}: "${filled}" has a placeholder left`,
        );
      }
    }
  });
});

test("a card is taken down only while one is up, and only a short one", () => {
  // The beat between an answer and what it causes: one word fills the
  // screen, then the scene. `big: ""` is what takes it down again.
  let reactions = 0;
  for (const [state, script] of entries) {
    let up: { at: number; text: string } | null = null;
    for (const b of script.beats) {
      if (b.big === undefined) continue;
      if (b.big !== "") {
        up = { at: b.at, text: b.big };
        continue;
      }
      assert.ok(up, `${state}: no card is up at ${b.at}`);
      assert.equal(b.at - up.at, REACTION_MS, state);
      assert.equal(up.at, 0, `${state}: a reaction opens its scene`);
      assert.ok(!/[ |{]/.test(up.text), `${state}: "${up.text}" is one word`);
      assert.ok([...up.text].length <= BIG_COLS, `${state}: "${up.text}"`);
      // The scene under it starts with the beat that takes the card down.
      assert.ok(b.caption !== undefined, `${state}: nothing follows the card`);
      up = null;
      reactions++;
    }
  }
  assert.ok(reactions >= 1, "no scene opens with a reaction card");
  // Long enough to read one word, short enough to be a beat.
  assert.ok(REACTION_MS >= 500 && REACTION_MS <= 900);
  assert.equal(SCRIPTS[PetState.JokeNo].beats[1]?.big, "");
});

test("the rows of one script all have the same number of lines", () => {
  for (const [state, script] of entries) {
    const specials = (script.specials ?? []).map((s) => s.row);
    const rows = [...(script.variants ?? []), ...specials];
    for (const row of rows) {
      assert.equal(row.length, rows[0]?.length, state);
    }
  }
});

test("a special says when it plays, and what it answers exists", () => {
  for (const [state, script] of entries) {
    // A state with specials counts its runs, so it needs rows to deal too.
    if (script.specials) assert.ok(script.variants?.length, state);
    const runs = new Set<number>();
    for (const s of script.specials ?? []) {
      assert.ok((s.run === undefined) !== (s.after === undefined), state);
      if (s.run !== undefined) {
        assert.ok(Number.isInteger(s.run) && s.run >= 1, state);
        assert.ok(!runs.has(s.run), `${state}: two rows for run ${s.run}`);
        runs.add(s.run);
      } else if (s.after !== undefined) {
        assert.ok(SCRIPTS[s.after].slight, `${state}: ${s.after} is no slight`);
      }
      // A script that counts one kind of row has specials of that kind.
      if (script.counts !== undefined) assert.equal(s.row[0], script.counts);
    }
    if (script.counts !== undefined) {
      const kinds = (script.variants ?? []).map((row) => row[0]);
      assert.ok(script.specials, `${state}: counts without specials`);
      assert.ok(kinds.includes(script.counts), `${state}: nothing to count`);
    }
    for (const id of script.forgives ?? []) {
      assert.ok(SCRIPTS[id].specials, `${state}: ${id} keeps no count`);
    }
    // A slight nothing brings up would stay with the pet for good.
    if (script.slight) {
      const answered = entries.some(([, other]) =>
        other.specials?.some((s) => s.after === state),
      );
      assert.ok(answered, `${state}: a slight no script brings up`);
    }
  }
});

test("beats are in order and inside their script", () => {
  for (const [state, script] of entries) {
    let last = 0;
    for (const b of script.beats) {
      assert.ok(b.at >= last, `${state}: beat at ${b.at} is out of order`);
      last = b.at;
      if (script.ms > 0) {
        assert.ok(b.at < script.ms, `${state}: beat at ${b.at} never plays`);
      }
    }
    if (script.beats.length > 0) {
      assert.equal(
        script.beats[0]?.at,
        0,
        `${state}: nothing on screen at first`,
      );
    }
  }
});

test("choices have short labels, real targets and a way out", () => {
  for (const [state, script] of entries) {
    const c = script.choice;
    if (!c) continue;
    assert.equal(script.ms, 0, `${state}: a choice waits for its answer`);
    for (const label of [c.yes, c.no]) {
      assertGlyphs(label, state);
      assert.ok(
        label.length >= 1 && label.length <= 5,
        `${state}: label "${label}"`,
      );
    }
    assert.ok(SCRIPTS[c.onYes], `${state}: onYes`);
    assert.ok(SCRIPTS[c.onNo], `${state}: onNo`);
  }
});

test("every script hands over to a state that exists", () => {
  for (const [state, script] of entries) {
    if (script.next !== undefined)
      assert.ok(SCRIPTS[script.next], `${state}: next`);
  }
  for (const gag of GAGS) assert.ok(SCRIPTS[gag.state], gag.state);
});

test("a state that waits for input has a rule that ends it", () => {
  // ms 0 means the FSM, not the clock, moves on: each of these has code in
  // petFsm.ts or modes.ts that leaves it. A new one must be added there too.
  const held = entries
    .filter(([, s]) => s.ms === 0 && !s.choice)
    .map(([id]) => id);
  assert.deepEqual(held.sort(), [
    PetState.Adopt,
    PetState.Dead,
    PetState.Feed,
    PetState.Idle,
    PetState.Menu,
    PetState.Pat,
    PetState.Shake,
    PetState.SoupBlow,
  ]);
});

test("the menu has display-font labels, icons and scripts to start", () => {
  assert.ok(MENU.length >= 2);
  for (const item of MENU) {
    assertGlyphs(item.label, "menu");
    assert.ok(item.label.length <= BIG_COLS, item.label);
    assert.ok(PROPS[item.icon], item.label);
    // Drawn twice the size, between the label, the arrows and the dots.
    const icon = PROPS[item.icon];
    assert.ok(icon.w <= 26 && icon.h <= 22, item.label);
    assert.ok(SCRIPTS[item.go], item.label);
  }
});

test("every snack on the feed menu has a sprite", () => {
  for (const row of SCRIPTS[PetState.Feed].variants ?? []) {
    assert.ok((row[1] ?? "") in PROPS, `no sprite for ${row[0]}`);
  }
});

test("a prop that comes from a variant row is a sprite in every row", () => {
  let slots = 0;
  eachRun((state, script, m) => {
    for (const b of script.beats) {
      if (b.prop === undefined || !b.prop.startsWith("{")) continue;
      const id = fill(b.prop, m);
      assert.ok(id in PROPS, `${state}, row ${m.variant}: no sprite "${id}"`);
      slots++;
    }
  });
  assert.ok(slots >= 3, "the gift picks its prop from its rows");
});

test("mood and feed lines, and what an activity's tick writes, fit", () => {
  const m = petIn(PetState.Idle, 0);
  for (const line of Object.values(MOODS)) {
    assertCaption(line, "mood", m);
  }
  assertCaption(FEED_LINES.balloon, "feed", m);
  for (const line of [FEED_LINES.more, FEED_LINES.nice, FEED_LINES.full]) {
    assertSub(line, "feed");
  }
  // A caption an activity's tick writes is a caption like any other.
  for (const a of ACTIVITIES) {
    for (const line of a.captions ?? []) {
      assertGlyphs(line, a.entry);
      assertCaption(line, a.entry, m);
    }
  }
});

test("the lines the scenes add on their own fit where they are drawn", () => {
  for (const line of [ADOPT_PROMPT, HICCUP_LINE]) {
    assertGlyphs(line, line);
  }
  // Under the question; where the sub line stands.
  assert.ok(ADOPT_PROMPT.length <= SMALL_COLS);
  assertSub(HICCUP_LINE, "hiccup");
});

test("the time away always fits after FOR", () => {
  const minute = 60 * 1000;
  const samples = [0, 1000, 89 * 1000, 90 * 1000, 89 * minute, 90 * minute];
  for (let h = 2; h < 24 * 400; h += 7) samples.push(h * 60 * minute);
  for (const ms of samples) {
    const text = formatAway(ms);
    assertGlyphs(text, "away");
    assert.ok(("FOR " + text).length <= SMALL_COLS, `"${text}" after ${ms} ms`);
  }
  assert.equal(formatAway(45 * 1000), "45 S");
  assert.equal(formatAway(12 * minute), "12 MIN");
  assert.equal(formatAway(3 * 60 * minute), "3 H");
  assert.equal(formatAway(48 * 60 * minute), "2 D");
  assert.equal(formatAway(-5), "0 S");
});

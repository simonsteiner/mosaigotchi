// The screen is 48 pixels wide, so every line of dialogue has a budget.
// These checks run each script with the longest name the owner can type and
// every variant row, and fail when a line would not fit, uses a character
// the fonts lack, or points at a state that has no script.

import assert from "node:assert/strict";
import { test } from "node:test";

import { FEED_LINES, MENU, MOODS, SCRIPTS, SOUP_LINES } from "./dialogue.ts";
import { hasGlyph, wrap } from "./font.ts";
import { NAME_MAX, cleanName } from "./looks.ts";
import { createModel, fill, formatAway, variantRows } from "./model.ts";
import { PROPS } from "./props.ts";
import { GAGS } from "./tuning.ts";
import {
  PetState,
  type PetModel,
  type PetStateId,
  type Script,
} from "./types.ts";

const LONG_NAME = "SCHNUGGI";
const SMALL_COLS = 12;
const BIG_COLS = 8;

const STATES = Object.values(PetState);
const entries = Object.entries(SCRIPTS) as [PetStateId, Script][];

/** A pet with the longest name and the widest numbers, in `state`. */
function petIn(state: PetStateId, variant: number): PetModel {
  const m = createModel();
  m.name = LONG_NAME;
  m.state = state;
  m.variant = variant;
  m.battery = 100;
  m.awayMs = 89 * 60 * 1000;
  return m;
}

/** Calls `check` once per variant row of every script. */
function eachRun(
  check: (state: PetStateId, script: Script, m: PetModel) => void,
) {
  for (const [state, script] of entries) {
    const rows = Math.max(1, variantRows(petIn(state, 0), state).length);
    for (let v = 0; v < rows; v++) check(state, script, petIn(state, v));
  }
}

function assertGlyphs(text: string, where: string): void {
  for (const ch of text) {
    assert.ok(hasGlyph(ch), `${where}: no glyph for "${ch}" in "${text}"`);
  }
}

function assertCaption(text: string, where: string): void {
  assertGlyphs(text, where);
  const lines = wrap(text, SMALL_COLS);
  assert.ok(
    lines.length <= 2,
    `${where}: caption "${text}" needs ${lines.length} lines`,
  );
  for (const word of text.split(" ")) {
    assert.ok(
      [...word].length <= SMALL_COLS,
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
      if (b.caption !== undefined) assertCaption(fill(b.caption, m), state);
    }
  });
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
        if (text === undefined) continue;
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

test("variant rows of one script all have the same number of lines", () => {
  for (const [state, script] of entries) {
    const rows = script.variants ?? [];
    for (const row of rows) {
      assert.equal(row.length, rows[0]?.length, state);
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

test("the menu has big-font labels, icons and scripts to start", () => {
  assert.ok(MENU.length >= 2);
  for (const item of MENU) {
    assertGlyphs(item.label, "menu");
    assert.ok(item.label.length <= BIG_COLS, item.label);
    assert.ok(PROPS[item.icon], item.label);
    const icon = PROPS[item.icon];
    assert.ok(
      icon.w * item.scale <= 30 && icon.h * item.scale <= 22,
      item.label,
    );
    assert.ok(SCRIPTS[item.go], item.label);
  }
});

test("every snack on the feed menu has a sprite", () => {
  for (const row of SCRIPTS[PetState.Feed].variants ?? []) {
    assert.ok((row[1] ?? "") in PROPS, `no sprite for ${row[0]}`);
  }
});

test("mood, feed and soup lines fit their slots", () => {
  const m = petIn(PetState.Idle, 0);
  for (const line of Object.values(MOODS)) assertCaption(fill(line, m), "mood");
  assertCaption(fill(FEED_LINES.balloon, m), "feed");
  for (const line of [FEED_LINES.more, FEED_LINES.nice, FEED_LINES.full]) {
    assertSub(line, "feed");
  }
  assert.equal(SOUP_LINES.length, 3);
  for (const line of SOUP_LINES) {
    assertGlyphs(line, "soup");
    // One line: the row below it holds the microphone arrows.
    assert.ok(line.length <= SMALL_COLS, line);
  }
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

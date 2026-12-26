// A card builds: one line more every CARD_LINE_MS, counted from the tick
// the engine set it. These tests draw cards at chosen ages, step the real
// state machine through the scripts that show one, and check every script
// leaves its card whole long enough to be read.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS } from "../dialogue.ts";
import { createFb, type FrameBuffer } from "../fb.ts";
import { EXAMPLES, NAME_MAX } from "../looks.ts";
import { createModel, fill, variantRows } from "../model.ts";
import { adopt, enter, step } from "../petFsm.ts";
import { CARD_LINE_MS, TICK_MS } from "../tuning.ts";
import {
  PetState,
  type PetModel,
  type PetStateId,
  type Script,
} from "../types.ts";
import { cardAge, cardLines, drawCard } from "./card.ts";
import { createView, render } from "./scene.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };
/** How long a card stands whole, at the least, before the next beat. */
const READ_MS = 800;
const LONG_NAME = "SCHNUGGI";
/**
 * A take of the owner's that makes the most lines, five: persist.ts caps
 * it at 40 characters, and words of seven go one to a line of twelve.
 */
const LONG_TAKE = "WWWWWWW WWWWWWW WWWWWWW WWWWWWW WWWWWWWW";

const lit = (fb: FrameBuffer): number =>
  fb.reduce((n, c) => n + (c ? 1 : 0), 0);

function card(text: string, age: number): FrameBuffer {
  const fb = createFb();
  drawCard(fb, text, 1, age);
  return fb;
}

function pet(state: PetStateId, name = "MIRA"): PetModel {
  const m = createModel(7);
  adopt(m, name, EXAMPLES[0]!.look, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

test("a card counts its lines, big and small together", () => {
  assert.equal(cardLines("OUCH."), 1);
  assert.equal(cardLines("PLANS MADE|NOBODY WILL FOLLOW UP"), 4);
  assert.equal(cardLines("KEEP THE CHARGER|- PIP"), 3);
  // A word too long for the display font: plain lines of twelve.
  assert.equal(cardLines("SOUP IS JUST WET SALAD"), 3);
  assert.equal(cardLines("PIGEONS KNOW THINGS"), 3);
  assert.equal(LONG_TAKE.length, 40);
  assert.equal(cardLines(LONG_TAKE), 5);
});

test("a card gets a line every CARD_LINE_MS, and no line moves", () => {
  for (const text of [
    "WHY DID I CROSS THE ROAD?",
    "PLANS MADE|NOBODY WILL FOLLOW UP",
    "KEEP THE CHARGER|- SCHNUGGI",
    LONG_TAKE,
  ]) {
    const n = cardLines(text);
    const whole = card(text, Infinity);
    let before = 0;
    for (let k = 0; k < n; k++) {
      const at = card(text, k * CARD_LINE_MS);
      // The same picture just before the next line is due.
      assert.deepEqual(card(text, (k + 1) * CARD_LINE_MS - 1), at, text);
      assert.ok(lit(at) > before, `${text}: line ${k + 1} adds nothing`);
      before = lit(at);
      // What shows stays where the whole card has it.
      at.forEach((c, i) => {
        if (c) assert.equal(c, whole[i], `${text}: line ${k + 1} moved`);
      });
    }
    assert.deepEqual(card(text, (n - 1) * CARD_LINE_MS), whole, text);
    assert.deepEqual(card(text, -5), card(text, 0), "never less than a line");
  }
});

test("the engine stamps a card with the state's clock", () => {
  const m = pet(S.JokeTell);
  const view = createView();
  const fb = createFb();
  const seen: { t: number; at: number; px: number; text: string }[] = [];
  for (let t = 0; t < SCRIPTS[S.JokeTell].ms - 100; t += TICK_MS) {
    step(m, TICK_MS, [], ENV, []);
    render(fb, m, view, TICK_MS);
    if (m.stage.big) {
      seen.push({
        t: m.stateMs,
        at: m.stage.bigAt,
        px: lit(fb),
        text: m.stage.big,
      });
    }
  }
  const [first, second] = [1400, 4200].map((beat) =>
    seen.filter((f) => f.at >= beat && f.at < beat + TICK_MS),
  );
  assert.ok(first && second && first.length > 20 && second.length > 20);
  assert.equal(first.length + second.length, seen.length);
  for (const run of [first, second]) {
    const head = run[0]!;
    const tail = run.at(-1)!;
    assert.equal(head.t, head.at, "the stamp is the tick the card came up");
    const n = cardLines(head.text);
    assert.ok(n >= 2, head.text);
    assert.ok(head.px < tail.px, "it starts with less than the whole card");
    // Whole from the last line on, and never a line fewer again.
    const whole = run.find((f) => f.t - f.at >= (n - 1) * CARD_LINE_MS)!;
    assert.equal(whole.px, tail.px);
    run.reduce((a, b) => (assert.ok(b.px >= a.px, "a line went away"), b));
  }
  // The second card starts over with one line.
  assert.ok(second[0]!.px < first.at(-1)!.px);
});

test("a reaction card is whole at once", () => {
  const m = pet(S.JokeNo);
  const fb = createFb();
  render(fb, m, createView(), TICK_MS);
  assert.equal(cardLines(m.stage.big), 1);
  assert.equal(cardAge(m), 0);
  const whole = createFb();
  drawCard(whole, m.stage.big, m.stage.tone, Infinity);
  assert.deepEqual(fb, whole);
});

test("a card that builds stands whole for 800 ms before the next beat", () => {
  assert.equal(LONG_NAME.length, NAME_MAX);
  const entries = Object.entries(SCRIPTS) as [PetStateId, Script][];
  let built = 0;
  for (const [state, script] of entries) {
    // The boot screen lays out its card itself (special.ts).
    if (state === S.Boot) continue;
    const m = pet(state, LONG_NAME);
    if (state === S.HotTake) m.takes = [LONG_TAKE];
    const rows = Math.max(1, variantRows(m, state).length);
    for (let v = 0; v < rows; v++) {
      m.variant = v;
      script.beats.forEach((b, i) => {
        if (!b.big) return;
        const n = cardLines(fill(b.big, m));
        if (n === 1) return;
        assert.ok(script.ms > 0, `${state}: a card that builds needs an end`);
        const whole = b.at + (n - 1) * CARD_LINE_MS;
        const until = script.beats[i + 1]?.at ?? script.ms;
        assert.ok(
          until - whole >= READ_MS,
          `${state}, row ${v}: "${b.big}" is whole for ${until - whole} ms`,
        );
        built++;
      });
    }
  }
  assert.ok(built >= 10, `only ${built} cards build`);
});

// The rules a player meets on the screen: the answer buttons, the
// wardrobe, the visitor, the adoption screen's preview. Each test steps
// the real state machine at TICK_MS and, where the rule is about what is
// drawn, renders the frame and reads it.

import assert from "node:assert/strict";
import { test } from "node:test";

import { FEED_LINES, SCRIPTS } from "./dialogue.ts";
import { BUTTON_H, BUTTON_W, BUTTON_X } from "./draw/hud.ts";
import { createView, render } from "./draw/scene.ts";
import { createFb, lineWidth, textBig, textBold } from "./fb.ts";
import { EXAMPLES, PLAIN_LOOK, cleanLook } from "./looks.ts";
import { createModel, setCaption } from "./model.ts";
import { restore, serialize } from "./persist.ts";
import { adopt, enter, preview, step } from "./petFsm.ts";
import * as T from "./tuning.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type HardwareInputEvent,
  type Look,
  type PetModel,
  type PetStateId,
} from "./types.ts";

const S = PetState;
const ENV = { mic: 0, shaking: false, timeScale: 1 };
const CHOICES = (Object.values(S) as PetStateId[]).filter(
  (s) => SCRIPTS[s].choice,
);

function pet(state: PetStateId, look: Look = EXAMPLES[0]!.look): PetModel {
  const m = createModel(7);
  adopt(m, "MIRA", look, []);
  m.plugged = true;
  enter(m, state, []);
  m.nextGagMs = Infinity;
  return m;
}

function run(
  m: PetModel,
  ms: number,
  inputs: HardwareInputEvent[] = [],
): Effect[] {
  const out: Effect[] = [];
  for (let t = 0; t < ms || t === 0; t += T.TICK_MS) {
    step(m, T.TICK_MS, t === 0 ? inputs : [], ENV, out);
  }
  return out;
}

const tap = (x: number, y: number): HardwareInputEvent => ({
  type: "tap",
  x,
  y,
});

function frame(m: PetModel): Uint8Array {
  const fb = createFb();
  render(fb, m, createView(), T.TICK_MS);
  return fb;
}

/** The pixels of a button's box that are lit. */
function litIn(fb: Uint8Array, x: number): number {
  let n = 0;
  for (let y = T.CHOICE_Y; y < T.CHOICE_Y + BUTTON_H; y++) {
    for (let dx = 0; dx < BUTTON_W; dx++) if (fb[y * SCREEN + x + dx]) n++;
  }
  return n;
}

test("there are choices to test, and each names a safe answer", () => {
  assert.deepEqual(
    [...CHOICES].sort(),
    [S.Gone, S.JokeAsk, S.SpaceAsk, S.SpaceSure].sort(),
  );
});

test("the tap rule's buttons are the drawn ones", () => {
  assert.equal(BUTTON_X.length, 2);
  for (const state of CHOICES) {
    const fb = frame(pet(state));
    for (const x of BUTTON_X) {
      // A solid button: its box is lit but for the lettering.
      assert.ok(litIn(fb, x) > BUTTON_W * BUTTON_H * 0.7, `${state} ${x}`);
    }
    // Nothing is drawn between or beside them that could pass for a third.
    const gap = BUTTON_X[0]! + BUTTON_W;
    for (let y = T.CHOICE_Y; y < T.CHOICE_Y + BUTTON_H; y++) {
      for (let x = gap; x < BUTTON_X[1]!; x++) {
        assert.equal(fb[y * SCREEN + x], 0, `${state} gap ${x},${y}`);
      }
    }
  }
  assert.equal(BUTTON_X[0]! + BUTTON_W <= SCREEN / 2, true);
  assert.equal(BUTTON_X[1]! >= SCREEN / 2, true);
});

test("a tap on a drawn button answers that button, corner to corner", () => {
  for (const state of CHOICES) {
    const c = SCRIPTS[state].choice!;
    const want = [c.onYes, c.onNo];
    for (const i of [0, 1]) {
      const x0 = BUTTON_X[i]!;
      const spots = [
        [x0, T.CHOICE_Y],
        [x0 + BUTTON_W - 1, T.CHOICE_Y],
        [x0, T.CHOICE_Y + BUTTON_H - 1],
        [x0 + BUTTON_W - 1, T.CHOICE_Y + BUTTON_H - 1],
        [x0 + (BUTTON_W >> 1), T.CHOICE_Y + (BUTTON_H >> 1)],
      ];
      for (const [x, y] of spots) {
        // Whichever button is lit: a swipe first lights the other one.
        for (const lit of [0, 1] as const) {
          const m = pet(state);
          m.cursor = lit;
          const out: Effect[] = [];
          step(m, T.TICK_MS, [tap(x!, y!)], ENV, out);
          assert.equal(m.state, want[i], `${state} ${x},${y} lit ${lit}`);
        }
      }
    }
  }
});

test("a tap off the buttons, or no tap at all, takes the harmless answer", () => {
  // What a stray touch must never do: leave, or wipe the empty house.
  const harm: Partial<Record<PetStateId, PetStateId>> = {
    [S.SpaceAsk]: S.SpaceSure,
    [S.SpaceSure]: S.Leaving,
    [S.Gone]: S.Adopt,
  };
  for (const state of CHOICES) {
    const c = SCRIPTS[state].choice!;
    const safe = c.safe === "yes" ? c.onYes : c.onNo;
    if (harm[state]) assert.notEqual(safe, harm[state], state);
    for (const [x, y] of [
      [40, 30],
      [5, 5],
      [75, T.CHOICE_Y - 1],
    ]) {
      const m = pet(state);
      assert.equal(m.cursor, c.safe === "yes" ? 0 : 1, state);
      step(m, T.TICK_MS, [tap(x!, y!)], ENV, []);
      assert.equal(m.state, safe, `${state} ${x},${y}`);
    }
    const idle = pet(state);
    run(idle, T.CHOICE_TIMEOUT_MS + 100);
    assert.notEqual(idle.state, harm[state] ?? "", state);
    // The lit button on screen is the one a stray tap takes.
    const fb = frame(pet(state));
    const at = BUTTON_X[c.safe === "yes" ? 0 : 1]! + 2;
    const other = BUTTON_X[c.safe === "yes" ? 1 : 0]! + 2;
    const y = T.CHOICE_Y + 1;
    assert.notEqual(fb[y * SCREEN + at], fb[y * SCREEN + other], state);
  }
});

/** Which weight a button's label is set in, read off the frame. */
function weightOf(m: PetModel, i: 0 | 1, label: string): string {
  m.cursor = i === 0 ? 1 : 0; // unlit: the ink is the only other colour
  const fb = frame(m);
  const x0 = BUTTON_X[i]!;
  const y0 = T.CHOICE_Y + 3;
  const body = fb[(T.CHOICE_Y + 1) * SCREEN + x0 + 2];
  const inked = (buf: Uint8Array, bare: boolean): string => {
    let rows = "";
    for (let y = y0; y < y0 + 7; y++) {
      for (let x = x0; x < x0 + BUTTON_W; x++) {
        const c = buf[y * SCREEN + x];
        rows += (bare ? c !== 0 : c !== body) ? "#" : ".";
      }
    }
    return rows;
  };
  const found: string[] = [];
  for (const bold of [true, false]) {
    const alone = createFb();
    const x = Math.round(x0 + BUTTON_W / 2 - lineWidth(label, bold) / 2);
    (bold ? textBold : textBig)(alone, label, x, y0, 1);
    if (inked(alone, true) === inked(fb, false)) {
      found.push(bold ? "bold" : "regular");
    }
  }
  assert.equal(found.length, 1, `${m.state} ${label}: ${found.join()}`);
  return found[0]!;
}

test("both labels of a choice are set in one weight", () => {
  for (const state of CHOICES) {
    const c = SCRIPTS[state].choice!;
    const m = pet(state);
    assert.equal(weightOf(m, 0, c.yes), weightOf(m, 1, c.no), state);
  }
});

test("STYLE walks the whole wardrobe, changes the picture and is saved", () => {
  for (const look of [EXAMPLES[0]!.look, ...EXAMPLES.map((e) => e.look)]) {
    const m = pet(S.Idle, look);
    const seen = new Set<string>();
    const pictures = new Set<string>();
    for (let i = 0; i < T.OUTFITS.length; i++) {
      const out: Effect[] = [];
      if (i === 0) enter(m, S.Style, out);
      else step(m, T.TICK_MS, [tap(40, 40)], ENV, out);
      assert.equal(m.state, S.Style);
      assert.ok(
        out.some((e) => e.kind === "save"),
        "saved",
      );
      seen.add(m.look.top);
      pictures.add(frame(m).join(","));
      const back = restore(serialize(m, 0), 0, 1);
      assert.equal(back.look.top, m.look.top, m.look.top);
      assert.deepEqual(cleanLook(back.look), m.look);
    }
    assert.deepEqual([...seen].sort(), [...T.OUTFITS].sort(), look.species);
    assert.equal(pictures.size, T.OUTFITS.length, `${look.species} pictures`);
    run(m, SCRIPTS[S.Style].ms + 100);
    assert.equal(m.state, S.Idle);
  }
});

test("a visitor is a starter that is not dressed like the pet", () => {
  for (const host of EXAMPLES) {
    const picks = new Set<number>();
    const m = pet(S.Idle, host.look);
    for (let i = 0; i < 60; i++) {
      enter(m, S.Visit, []);
      const guest = EXAMPLES[m.visitor];
      assert.ok(guest, `visitor ${m.visitor}`);
      assert.notEqual(guest.look.top, m.look.top, host.id);
      picks.add(m.visitor);
      assert.doesNotThrow(() => frame(m));
    }
    assert.ok(picks.size >= 4, `${host.id} only ever meets ${picks.size}`);
  }
});

test("the preview shows a look on the adoption screen and nowhere else", () => {
  const m = createModel(3);
  enter(m, S.Adopt, []);
  const empty = frame(m).join(",");
  const look = EXAMPLES[3]!.look;
  preview(m, " zest_ ", look);
  assert.equal(m.name, "ZEST");
  assert.deepEqual(m.look, look);
  assert.notEqual(m.look, look, "a copy, not the caller's object");
  assert.notEqual(frame(m).join(","), empty);
  assert.equal(m.state, S.Adopt);

  const home = pet(S.Idle);
  const before = { ...home.look };
  preview(home, "OTHER", look);
  assert.equal(home.name, "MIRA");
  assert.deepEqual(home.look, before);
});

test("a look that names no part is made drawable on the way in", () => {
  const odd = { ...EXAMPLES[0]!.look, hairStyle: "mullet" } as unknown as Look;
  const m = createModel(3);
  enter(m, S.Adopt, []);
  preview(m, "X", odd);
  assert.deepEqual(m.look, cleanLook(odd));
  assert.doesNotThrow(() => frame(m));
  assert.equal(adopt(m, "X", odd, []), true);
  assert.deepEqual(m.look, cleanLook(odd));
  assert.doesNotThrow(() => frame(m));
  run(m, 3000);
  assert.doesNotThrow(() => frame(m));

  const none = createModel(3);
  adopt(none, "X", null as unknown as Look, []);
  assert.deepEqual(none.look, PLAIN_LOOK);
  assert.notEqual(none.look, PLAIN_LOOK);
});

test("the battery does not drain before somebody lives here", () => {
  const m = createModel(3);
  const full = m.battery;
  run(m, SCRIPTS[S.Boot].ms + 100);
  assert.equal(m.state, S.Adopt);
  // Most of an hour in the creator, at the fastest clock.
  const out: Effect[] = [];
  for (let t = 0; t < 60000; t += T.TICK_MS) {
    step(m, T.TICK_MS, [], { ...ENV, timeScale: 60 }, out);
  }
  assert.equal(m.battery, full);
  assert.equal(m.state, S.Adopt);
  // It still charges there, and drains once the pet has moved in.
  m.battery = 50;
  run(m, 2000, [{ type: "usb", plugged: true }]);
  assert.ok(m.battery > 50);
  run(m, 0, [{ type: "usb", plugged: false }]);
  adopt(m, "MIRA", EXAMPLES[0]!.look, []);
  const level = m.battery;
  run(m, 2000);
  assert.ok(m.battery < level);
});

test("only a line that opens with {N} sets the name apart", () => {
  for (const [name, state] of [
    ["PAT", S.Pat],
    ["NEW", S.Style],
    ["NEED", S.SpaceAsk],
    ["BLOW", S.SoupBlow],
  ] as const) {
    const m = pet(S.Idle);
    m.name = name;
    enter(m, state, []);
    run(m, 100);
    assert.ok(m.stage.caption.startsWith(name), `${state}: ${m.stage.caption}`);
    assert.equal(m.stage.named, false, state);
  }
  const m = pet(S.Feed);
  assert.equal(m.stage.caption, "MIRA GETS A SNACK");
  assert.equal(m.stage.named, true);
  setCaption(m, "NO NAME HERE");
  assert.equal(m.stage.named, false);
});

test("a waiting pet says that a tap throws another snack", () => {
  const m = pet(S.Feed);
  m.stats.fullness = 10;
  run(m, 500);
  assert.equal(m.stage.sub, "");
  run(m, 1500);
  assert.equal(m.state, S.Feed);
  assert.equal(m.stage.sub, FEED_LINES.more);
  const before = m.stats.fullness;
  run(m, 0, [tap(40, 40)]);
  run(m, 900);
  assert.ok(m.stats.fullness > before, "the tap fed the pet");
});

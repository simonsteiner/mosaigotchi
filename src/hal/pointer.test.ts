// The touch panel maps the page's pointer events onto the 80 pixel grid.
// A stand-in element is enough: the module only listens, measures the
// element's box and captures the pointer.

import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_LOOK } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { adopt, enter, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import {
  PetState,
  SCREEN,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
} from "../engine/types.ts";
import { createPointer } from "./pointer.ts";

type Listener = (e: unknown) => void;

/** A screen 480 CSS pixels a side with its corner at (100, 50). */
function harness(side = 480) {
  const listeners = new Map<string, Listener>();
  const events: HardwareInputEvent[] = [];
  const screen = {
    addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
    getBoundingClientRect: () => ({
      left: 100,
      top: 50,
      width: side,
      height: side,
    }),
    setPointerCapture: () => {},
  } as unknown as HTMLElement;
  const stop = createPointer(screen, (ev) => events.push(ev));
  /** A pointer event at a logical pixel of the matrix. */
  const fire = (type: string, x: number, y: number, t: number) =>
    listeners.get(type)?.({
      pointerId: 1,
      pointerType: "touch",
      button: 0,
      clientX: 100 + (x * side) / SCREEN,
      clientY: 50 + (y * side) / SCREEN,
      timeStamp: t,
    });
  const key = (k: string) =>
    listeners.get("keydown")?.({ key: k, preventDefault: () => {} });
  return { events, fire, key, stop, listeners };
}

test("a tap lands on the logical pixel under the finger", () => {
  for (const side of [480, 400, 280, 1440]) {
    const h = harness(side);
    h.fire("pointerdown", 20.4, 66.6, 0);
    h.fire("pointerup", 20.4, 66.6, 90);
    assert.deepEqual(h.events, [{ type: "tap", x: 20, y: 66 }], `${side} px`);
  }
});

test("a tap on the very edge stays on the screen", () => {
  const h = harness();
  h.fire("pointerdown", SCREEN, SCREEN, 0);
  h.fire("pointerup", SCREEN, SCREEN, 50);
  assert.deepEqual(h.events, [{ type: "tap", x: 79, y: 79 }]);
});

test("a press held too long or moved too far is no tap", () => {
  const slow = harness();
  slow.fire("pointerdown", 40, 60, 0);
  slow.fire("pointerup", 40, 60, 900);
  assert.deepEqual(slow.events, []);
  const far = harness();
  far.fire("pointerdown", 40, 60, 0);
  far.fire("pointerup", 49, 60, 100);
  assert.deepEqual(far.events, []);
});

test("dragging left brings the next item, dragging right the one before", () => {
  const h = harness();
  h.fire("pointerdown", 60, 70, 0);
  h.fire("pointermove", 45, 70, 60);
  h.fire("pointerup", 40, 71, 120);
  h.fire("pointerdown", 20, 70, 500);
  h.fire("pointerup", 40, 69, 620);
  assert.deepEqual(h.events, [
    { type: "swipe", step: 1 },
    { type: "swipe", step: -1 },
  ]);
});

test("a quick flick across the head is still a swipe", () => {
  const h = harness();
  h.fire("pointerdown", 60, 30, 0);
  h.fire("pointermove", 50, 30, 40);
  h.fire("pointermove", 38, 30, 80);
  h.fire("pointerup", 30, 30, 120);
  assert.deepEqual(h.events, [{ type: "swipe", step: 1 }]);
});

test("stroking the head back and forth is a rub, and never a swipe", () => {
  const h = harness();
  h.fire("pointerdown", 30, 25, 0);
  h.fire("pointermove", 38, 25, 50);
  h.fire("pointermove", 30, 25, 100);
  h.fire("pointermove", 39, 26, 150);
  h.fire("pointermove", 30, 26, 400);
  h.fire("pointerup", 52, 26, 450);
  assert.ok(h.events.length >= 2);
  for (const ev of h.events) assert.equal(ev.type, "rub");
  assert.deepEqual(h.events[0], { type: "rub", x: 30, y: 25 });
});

test("a slow stroke one way over the head is a rub, and a swipe at the end", () => {
  const h = harness();
  h.fire("pointerdown", 20, 20, 0);
  h.fire("pointermove", 26, 20, 200);
  h.fire("pointermove", 34, 20, 400);
  h.fire("pointerup", 44, 20, 600);
  assert.deepEqual(h.events, [
    { type: "rub", x: 34, y: 20 },
    { type: "swipe", step: -1 },
  ]);
});

/** A drag of 30 pixels to the left along `row`, evenly, in `ms`. */
function dragLeft(row: number, ms: number): HardwareInputEvent[] {
  const h = harness();
  h.fire("pointerdown", 60, row, 0);
  for (let i = 1; i <= 10; i++) {
    h.fire("pointermove", 60 - 3 * i, row, (ms * i) / 10);
  }
  h.fire("pointerup", 30, row, ms);
  return h.events;
}

/** Somebody home, and the engine in `state`. */
function petIn(state: PetStateId): PetModel {
  const m = createModel(7);
  enter(m, PetState.Adopt, []);
  adopt(m, "PIP", DEFAULT_LOOK, []);
  enter(m, state, []);
  return m;
}

const STILL = { mic: 0, shaking: false, timeScale: 1 };

test("a drag over the menu browses it, however slow and on any row", () => {
  for (const row of [20, 40, 47, 48, 60]) {
    for (const ms of [150, 240, 300, 500, 900]) {
      const m = petIn(PetState.Menu);
      step(m, TICK_MS, dragLeft(row, ms), STILL, []);
      assert.equal(m.state, PetState.Menu, `row ${row}, ${ms} ms`);
      assert.equal(m.menu, 1, `row ${row}, ${ms} ms`);
    }
  }
});

test("a slow drag over a choice moves its cursor", () => {
  const m = petIn(PetState.JokeAsk);
  m.cursor = 0;
  step(m, TICK_MS, dragLeft(40, 400), STILL, []);
  assert.equal(m.cursor, 1);
});

test("a slow stroke over the idle pet's head pats it and opens no menu", () => {
  const m = petIn(PetState.Idle);
  step(m, TICK_MS, dragLeft(30, 500), STILL, []);
  assert.equal(m.state, PetState.Pat);
});

test("moving a finger below the head never rubs", () => {
  const h = harness();
  h.fire("pointerdown", 30, 60, 0);
  h.fire("pointermove", 40, 60, 200);
  h.fire("pointermove", 30, 60, 400);
  h.fire("pointerup", 31, 60, 600);
  assert.deepEqual(h.events, []);
});

test("the keys do what a finger does", () => {
  const h = harness();
  h.key("ArrowRight");
  h.key("ArrowLeft");
  h.key("Enter");
  h.key("x");
  assert.deepEqual(h.events, [
    { type: "swipe", step: 1 },
    { type: "swipe", step: -1 },
    { type: "tap", x: SCREEN / 2, y: SCREEN / 2 },
  ]);
});

test("stopping removes every listener", () => {
  const h = harness();
  assert.ok(h.listeners.size >= 5);
  h.stop();
  assert.equal(h.listeners.size, 0);
});

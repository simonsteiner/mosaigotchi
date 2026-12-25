// The press rule of a held button: what a key, its repeats, the click the
// browser adds to a key, a bare click and a blur each do to the hold.

import assert from "node:assert/strict";
import { test } from "node:test";

import { createButtonPress, type ButtonEvent } from "./buttonPress.ts";

/** Runs events through one button and returns the hold's changes. */
function run(
  press: ReturnType<typeof createButtonPress>,
  events: ButtonEvent[],
) {
  return events.flatMap((e) => press.read(e));
}

const keydown = (key: string, repeat = false): ButtonEvent => ({
  type: "keydown",
  key,
  repeat,
});
const keyup = (key: string): ButtonEvent => ({ type: "keyup", key });
/** A click as the browser makes one for a key, or for no device at all. */
const bare: ButtonEvent = { type: "click", detail: 0 };

test("Enter held with its repeats and their clicks is one press", () => {
  const press = createButtonPress();
  const changes = run(press, [
    keydown("Enter"),
    bare,
    keydown("Enter", true),
    bare,
    keydown("Enter", true),
    bare,
    keyup("Enter"),
  ]);
  assert.deepEqual(changes, [true, false]);
});

test("Space, which clicks when it is let go, is one press", () => {
  const press = createButtonPress();
  // The browser clicks after the keyup, before the task that settles.
  const changes = run(press, [keydown(" "), keyup(" "), bare]);
  assert.deepEqual(changes, [true, false]);
});

test("a click with no pointer and no key is one short press", () => {
  const press = createButtonPress();
  assert.deepEqual(press.read(bare), [true, false]);
  assert.deepEqual(press.read(bare), [true, false], "and so is the next");
});

test("once a key press has settled, a bare click is a press again", () => {
  const press = createButtonPress();
  run(press, [keydown("Enter"), bare, keyup("Enter")]);
  assert.deepEqual(press.read(bare), [], "still the key's click");
  press.settle();
  assert.deepEqual(press.read(bare), [true, false]);
});

test("a pointer's click is no press: the pointer held the button itself", () => {
  const press = createButtonPress();
  assert.deepEqual(press.read({ type: "click", detail: 1 }), []);
  assert.deepEqual(press.read({ type: "click", detail: 2 }), []);
});

test("losing the focus mid-press lets go and forgets the key", () => {
  const press = createButtonPress();
  const changes = run(press, [keydown(" "), { type: "blur" }]);
  assert.deepEqual(changes, [true, false]);
  assert.deepEqual(press.read(bare), [true, false], "no key press is left");
});

test("other keys, and other events, do nothing to the hold", () => {
  const press = createButtonPress();
  const changes = run(press, [
    keydown("a"),
    keyup("a"),
    keydown("Tab"),
    { type: "focus" },
  ]);
  assert.deepEqual(changes, []);
  assert.deepEqual(
    press.read(bare),
    [true, false],
    "and they are no key press",
  );
});

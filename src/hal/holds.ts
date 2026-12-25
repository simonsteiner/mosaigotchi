// The stand-ins a desktop has for a hand on the device: a held Pat, Shake
// or Blow, by button or by the P, S and B keys. A click is a press of a
// few milliseconds, shorter than a tick of the engine and far shorter than
// the shake the motion rule waits for, so each stand-in here makes even
// the shortest press count. No DOM: the clock comes in as a number.

import { SHAKE_START_MS, TICK_MS } from "../engine/tuning.ts";

/**
 * How long a press of Shake lasts at least: what the engine waits for
 * before it believes a shake, and a few ticks on top, since a late frame
 * can swallow one.
 */
export const SHAKE_PRESS_MS = SHAKE_START_MS + 4 * TICK_MS;
/** A press of Blow is a puff of at least this long. */
export const BLOW_PRESS_MS = 6 * TICK_MS;

/**
 * A hand that pats while it is held: one rub at once, so the shortest
 * click is a pat, then one every `everyMs`, as a finger on the screen
 * gives.
 */
export function createPatHold(everyMs: number) {
  let held = false;
  let owed = false;
  let last = -Infinity;
  return {
    set(on: boolean): void {
      if (on && !held) owed = true;
      held = on;
    },
    /** True when a rub is due at `now`; the caller sends it. */
    due(now: number): boolean {
      if (!owed && (!held || now - last < everyMs)) return false;
      owed = false;
      last = now;
      return true;
    },
    /** The window lost focus: nothing is held, nothing owed. */
    drop(): void {
      held = false;
      owed = false;
    },
  };
}

/** A hold that reads as on while held, and for `minMs` from its start. */
export function createLatch(minMs: number) {
  let held = false;
  let until = -Infinity;
  return {
    set(on: boolean, now: number): void {
      if (on && !held) until = now + minMs;
      held = on;
    },
    on(now: number): boolean {
      return held || now < until;
    },
    drop(): void {
      held = false;
      until = -Infinity;
    },
  };
}

/** Input types a letter key writes nothing into. */
const NO_TEXT: ReadonlySet<string> = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/**
 * True when a letter typed with the focus on `el` belongs to it: a text
 * field, a text area, a list (letters jump to an option) or editable
 * text. A slider, a radio button and a checkbox take no letters, so P, S
 * and B still reach the pet from there.
 */
export function typesText(el: {
  tagName: string;
  isContentEditable?: boolean;
  type?: unknown;
}): boolean {
  if (el.isContentEditable) return true;
  const tag = el.tagName.toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  return !NO_TEXT.has(String(el.type ?? "text").toLowerCase());
}

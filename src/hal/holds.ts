// The stand-ins a desktop has for a hand on the device: a held Pat, Shake
// or Blow, by button or by the P, S and B keys. A click is a press of a
// few milliseconds, shorter than a tick of the engine and far shorter than
// the shake the motion rule waits for, so each stand-in here makes even
// the shortest press count. No DOM: the clock comes in as a number.

import { SHAKE_START_MS, TICK_MS } from "../engine/tuning.ts";
import type { Takes } from "./types.ts";

/**
 * How long a press of Shake lasts at least: what the engine waits for
 * before it believes a shake, and a few ticks on top, since a late frame
 * can swallow one.
 */
export const SHAKE_PRESS_MS = SHAKE_START_MS + 4 * TICK_MS;
/** A press of Blow is a puff of at least this long. */
export const BLOW_PRESS_MS = 6 * TICK_MS;

/** Who holds a stand-in down: its key, or its hand on the page. */
export type Holder = "key" | "hand";

/**
 * The two holders of one stand-in. It is held while either is down, so
 * letting go of the key does not end what the hand still holds.
 */
function createHolders() {
  const down = { key: false, hand: false };
  return {
    /**
     * Sets one holder; true when that holder went down. A key that
     * repeats is down already, and a hand pressed while the key is held
     * is a press of its own.
     */
    set(who: Holder, on: boolean): boolean {
      const was = down[who];
      down[who] = on;
      return on && !was;
    },
    any: (): boolean => down.key || down.hand,
    drop(): void {
      down.key = false;
      down.hand = false;
    },
  };
}

/**
 * A hand that pats while it is held: one rub at once, so the shortest
 * click is a pat, then one every `everyMs`, as a finger on the screen
 * gives.
 */
export function createPatHold(everyMs: number) {
  const holders = createHolders();
  let owed = false;
  let last = -Infinity;
  return {
    set(who: Holder, on: boolean): void {
      if (holders.set(who, on)) owed = true;
    },
    /** True when a rub is due at `now`; the caller sends it. */
    due(now: number): boolean {
      if (!owed && (!holders.any() || now - last < everyMs)) return false;
      owed = false;
      last = now;
      return true;
    },
    /** The window lost focus: nothing is held, nothing owed. */
    drop(): void {
      holders.drop();
      owed = false;
    },
  };
}

/**
 * A hold that reads as on while held, and for `minMs` from its start.
 * A press that begins while the pet takes none (`taken` false) gets no
 * minimum: it is only as long as it is held. So a click at a resting
 * Shake does not last into the scene that comes next, while a hand that
 * stays down does, and counts from there like a shake of the device.
 */
export function createLatch(minMs: number) {
  const holders = createHolders();
  let until = -Infinity;
  return {
    /** A holder goes down at `now`; `taken`: the pet takes it right now. */
    down(who: Holder, now: number, taken: boolean): void {
      if (holders.set(who, true) && taken) until = now + minMs;
    },
    up(who: Holder): void {
      holders.set(who, false);
    },
    on(now: number): boolean {
      return holders.any() || now < until;
    },
    drop(): void {
      holders.drop();
      until = -Infinity;
    },
  };
}

/** What a key stands in for. */
export type StandIn = "pat" | "shake" | "blow";

/**
 * The three stand-ins of the page. `read` says what the pet takes when a
 * press begins; the clock comes in with every call.
 */
export function createStandIns(patEveryMs: number, read: () => Takes) {
  const shake = createLatch(SHAKE_PRESS_MS);
  const blow = createLatch(BLOW_PRESS_MS);
  const pat = createPatHold(patEveryMs);
  return {
    hold(which: StandIn, who: Holder, on: boolean, now: number): void {
      if (which === "pat") pat.set(who, on);
      else if (which === "shake") {
        if (on) shake.down(who, now, read().shake);
        else shake.up(who);
      } else if (on) blow.down(who, now, read().blow);
      else blow.up(who);
    },
    shaking: (now: number): boolean => shake.on(now),
    blowing: (now: number): boolean => blow.on(now),
    /** True when a rub is due at `now`; the caller sends it. */
    patDue: (now: number): boolean => pat.due(now),
    /** The window lost focus: nothing is held any more. */
    drop(): void {
      shake.drop();
      blow.drop();
      pat.drop();
    },
  };
}

const KEYS: Readonly<Record<string, StandIn>> = {
  p: "pat",
  s: "shake",
  b: "blow",
};

/** What the key rules read off a KeyboardEvent. */
export interface KeyPress {
  type: string;
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

/**
 * The rules of the P, S and B keys. read() says which stand-ins a key
 * event presses or lets go:
 * - A key let go is let go, wherever the focus went while it was down
 *   and whatever a modifier made of its letter since: the release goes
 *   by the physical key (`code`), which Option or Shift do not change.
 * - A letter let go under Command sends no keyup at all, so letting go
 *   of Command lets go of every key.
 * - A key pressed with Ctrl, Command or Alt is a shortcut, and one
 *   pressed where a letter types (`typing`) is that letter: neither
 *   reaches the pet.
 */
export function createKeyHolds() {
  /** The stand-in each physical key holds down. */
  const down = new Map<string, StandIn>();
  return {
    read(e: KeyPress, typing: boolean): [StandIn, boolean][] {
      // Autofill and extensions send key events that carry no key.
      const key = (e.key ?? "").toLowerCase();
      const code = e.code || key;
      if (e.type === "keyup") {
        if (key === "meta" || key === "os") {
          const all = [...new Set(down.values())];
          down.clear();
          return all.map((which) => [which, false]);
        }
        const which = down.get(code) ?? KEYS[key];
        down.delete(code);
        return which ? [[which, false]] : [];
      }
      if (e.ctrlKey || e.metaKey || e.altKey || typing) return [];
      const which = KEYS[key];
      if (!which) return [];
      down.set(code, which);
      return [[which, true]];
    },
    /** The window lost focus: its keyups will never come. */
    drop(): void {
      down.clear();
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

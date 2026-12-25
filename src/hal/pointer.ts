// The touch panel of the simulator: turns pointer and key events on the
// screen element into the engine's taps, swipes and rubs, in logical pixels.

import { SCREEN, type HardwareInputEvent } from "../engine/types.ts";

/**
 * Rows above this take a rub. It is an approximation on purpose: the touch
 * panel does not know what is drawn, and the engine does not tell it where
 * the head is. With the pet standing on the ground row, a person's or a
 * cat's head spans rows 18 to 51 and a plant's rows 28 to 59, so the zone
 * takes in the hair, hats and all of a person's face, and stops short of
 * the lowest rows of a plant's head. Distances are in logical pixels of
 * the 80 pixel screen.
 */
const RUB_ZONE_Y = Math.round(SCREEN * 0.6);
const RUB_START_PX = 10;
/** A hand that keeps rubbing reports it this often. */
export const RUB_EVERY_MS = 120;
/** Where a pat lands that has no finger behind it: on top of the head. */
export const PAT_AT = { x: SCREEN / 2, y: Math.round(SCREEN * 0.3) } as const;
/** A stroke over the head that is quicker than this and never turns back
 * is a swipe on its way through, not a rub. A slower one that never turns
 * back is both: it rubs on the way and is a swipe when the finger lifts,
 * so a slow drag still browses the menu, where a rub means nothing. */
const FLICK_MS = 250;
const SWIPE_PX = 16;
const TAP_MS = 400;
const TAP_PX = 7;

interface Press {
  id: number;
  x0: number;
  y0: number;
  t0: number;
  lastX: number;
  /** Horizontal travel inside the rub zone, back and forth added up. */
  rubTravel: number;
  /** Which way the finger last moved there (-1, 0 or 1), and whether it
   * has turned back since. */
  dir: number;
  turned: boolean;
  rubbing: boolean;
  lastRub: number;
}

function toCell(v: number): number {
  return Math.min(SCREEN - 1, Math.max(0, Math.floor(v)));
}

/** Listens on the screen element; the returned function stops listening. */
export function createPointer(
  screen: HTMLElement,
  emit: (ev: HardwareInputEvent) => void,
): () => void {
  let press: Press | null = null;

  // Where the finger looks to be is where it is: during the soup game CSS
  // turns the device over and the engine flips the frame, which cancel out.
  function locate(e: PointerEvent): { x: number; y: number } {
    const r = screen.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / (r.width || 1)) * SCREEN,
      y: ((e.clientY - r.top) / (r.height || 1)) * SCREEN,
    };
  }

  function onDown(e: PointerEvent): void {
    if (press || (e.pointerType === "mouse" && e.button !== 0)) return;
    const p = locate(e);
    press = {
      id: e.pointerId,
      x0: p.x,
      y0: p.y,
      t0: e.timeStamp,
      lastX: p.x,
      rubTravel: 0,
      dir: 0,
      turned: false,
      rubbing: false,
      lastRub: -RUB_EVERY_MS,
    };
    try {
      screen.setPointerCapture(e.pointerId);
    } catch {
      // A pointer that is already gone cannot be captured; the press still
      // works for as long as it stays over the screen.
    }
  }

  function onMove(e: PointerEvent): void {
    if (!press || e.pointerId !== press.id) return;
    const p = locate(e);
    if (p.y < RUB_ZONE_Y) {
      const dx = p.x - press.lastX;
      press.rubTravel += Math.abs(dx);
      if (Math.abs(dx) >= 0.5) {
        if (press.dir !== 0 && Math.sign(dx) !== press.dir) press.turned = true;
        press.dir = Math.sign(dx);
      }
      const lingering = e.timeStamp - press.t0 > FLICK_MS;
      if (press.rubTravel >= RUB_START_PX && (press.turned || lingering)) {
        press.rubbing = true;
      }
      if (press.rubbing && e.timeStamp - press.lastRub >= RUB_EVERY_MS) {
        press.lastRub = e.timeStamp;
        emit({ type: "rub", x: toCell(p.x), y: toCell(p.y) });
      }
    }
    press.lastX = p.x;
  }

  function onUp(e: PointerEvent): void {
    if (!press || e.pointerId !== press.id) return;
    const done = press;
    press = null;
    // Back and forth is a rub and nothing else. One way, the stroke was a
    // swipe as well, however slow: the engine takes whichever means
    // something in its state (a pat ignores the swipe, a menu the rubs).
    if (done.rubbing && done.turned) return;
    const p = locate(e);
    const dx = p.x - done.x0;
    const dy = p.y - done.y0;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      // Dragging the content left brings the next item in.
      emit({ type: "swipe", step: dx < 0 ? 1 : -1 });
    } else if (e.timeStamp - done.t0 <= TAP_MS && Math.hypot(dx, dy) < TAP_PX) {
      emit({ type: "tap", x: toCell(p.x), y: toCell(p.y) });
    }
  }

  function onCancel(e: PointerEvent): void {
    if (press && e.pointerId === press.id) press = null;
  }

  // The keyboard's way to do what a finger does: arrows browse, Enter and
  // Space press the middle of the screen.
  function onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight") emit({ type: "swipe", step: 1 });
    else if (e.key === "ArrowLeft") emit({ type: "swipe", step: -1 });
    else if (e.key === "Enter" || e.key === " ") {
      if (!e.repeat) emit({ type: "tap", x: SCREEN / 2, y: SCREEN / 2 });
    } else return;
    e.preventDefault();
  }

  screen.addEventListener("pointerdown", onDown);
  screen.addEventListener("pointermove", onMove);
  screen.addEventListener("pointerup", onUp);
  screen.addEventListener("pointercancel", onCancel);
  screen.addEventListener("keydown", onKey);
  return () => {
    screen.removeEventListener("pointerdown", onDown);
    screen.removeEventListener("pointermove", onMove);
    screen.removeEventListener("pointerup", onUp);
    screen.removeEventListener("pointercancel", onCancel);
    screen.removeEventListener("keydown", onKey);
  };
}

// The touch panel of the simulator: turns pointer and key events on the
// screen element into the engine's taps, swipes and rubs, in logical pixels.

import { SCREEN, type HardwareInputEvent } from "../engine/types.ts";

/** Rows above this are the pet's hair: moving a finger there is a rub. */
const RUB_ZONE_Y = SCREEN / 3;
const RUB_START_PX = 6;
const RUB_EVERY_MS = 120;
const SWIPE_PX = 10;
const TAP_MS = 400;
const TAP_PX = 4;

interface Press {
  id: number;
  x0: number;
  y0: number;
  t0: number;
  lastX: number;
  /** Horizontal travel inside the rub zone, back and forth added up. */
  rubTravel: number;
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
      press.rubTravel += Math.abs(p.x - press.lastX);
      if (press.rubTravel >= RUB_START_PX) press.rubbing = true;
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
    if (done.rubbing) return;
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

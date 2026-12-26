// The dead line at the lab's foot (lab.css) lies over the last rows of the
// scrolling panel. That is right for a row nobody is on and wrong for the
// control in use: a battery slider near the panel's edge, run down to 0,
// would vanish under the line that says what wakes the device, and a press
// at it would land on the line. So the panel scrolls that one control
// clear, by no more than it takes, and moves for no other.

/** Room left between a control and the line, in px. */
export const CLEAR_GAP = 8;

/**
 * Frames after a focus by key in which the browser may still scroll the
 * panel on its own. Firefox does it in the first; the second is a margin.
 */
const SETTLE_FRAMES = 2;

export interface Span {
  readonly top: number;
  readonly bottom: number;
}

/**
 * How far the panel scrolls on so that `control` stands clear of the line
 * whose top is `lineTop`: 0 when it is clear already. A control too tall
 * for the room keeps its top in the panel, which begins at `panelTop`.
 */
export function scrollToClear(
  control: Span,
  lineTop: number,
  panelTop: number,
): number {
  const under = control.bottom - lineTop;
  if (under <= 0) return 0;
  const room = Math.max(0, Math.floor(control.top - panelTop));
  return Math.min(Math.ceil(under + CLEAR_GAP), room);
}

/**
 * Calls `again` in each of the next `frames` frames for as long as `still`
 * holds: the first frame in which it does not ends the run. `frame` is the
 * browser's requestAnimationFrame, or the queue a test steps by hand.
 */
export function inFrames(
  frames: number,
  still: () => boolean,
  again: () => void,
  frame: (run: () => void) => unknown,
): void {
  if (frames < 1) return;
  frame(() => {
    if (!still()) return;
    again();
    inFrames(frames - 1, still, again, frame);
  });
}

/** What a hand can be on: a press elsewhere in the lab is on no control. */
const CONTROLS = "input, select, textarea, button, summary";

/**
 * Wires the lab's own copy of the dead line: whenever it gets its box (the
 * screen dies, or a dead window gets low enough for this copy), the
 * control in use is scrolled clear of it.
 */
export function initLabFoot(lab: HTMLElement, panel: HTMLElement): void {
  const line = lab.querySelector<HTMLElement>(".dead-note");
  if (!line) return;
  const foot = line;
  /** The control under a pointer that is down, and that pointer's id. */
  let pressed: Element | null = null;
  let pressedBy = -1;
  /** The last input was a key, so a focus that follows is the keyboard's. */
  let byKey = false;
  let shown = false;

  function clear(control: Element | null): void {
    if (!control || !lab.contains(control) || foot.contains(control)) return;
    const at = foot.getBoundingClientRect();
    // CSS shows this copy in a low window beside the device only.
    if (at.height === 0) return;
    const top = scrollToClear(
      control.getBoundingClientRect(),
      at.top,
      panel.getBoundingClientRect().top,
    );
    if (top > 0) panel.scrollBy({ top });
  }

  // A touch moves no focus to a slider, so the control under a pointer
  // that is still down counts as in use. Only the main button or the
  // first finger: a second finger that comes and goes changes nothing.
  function press(event: PointerEvent): void {
    byKey = false;
    if (!event.isPrimary || event.button !== 0) return;
    const on =
      event.target instanceof Element ? event.target.closest(CONTROLS) : null;
    pressed = on && lab.contains(on) ? on : null;
    pressedBy = event.pointerId;
  }
  function release(event: PointerEvent): void {
    if (event.pointerId === pressedBy) pressed = null;
  }
  document.addEventListener("pointerdown", press, true);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // A press can end with no release: a menu opens, the window goes.
  for (const type of ["contextmenu", "blur"]) {
    window.addEventListener(type, () => (pressed = null));
  }
  document.addEventListener("keydown", () => (byKey = true), true);
  // A wheel after the focus is no key either: what it scrolls under the
  // line stays there.
  document.addEventListener("wheel", () => (byKey = false), {
    capture: true,
    passive: true,
  });

  // The panel's scroll padding keeps a control the keyboard reaches clear
  // of the line, except a tall one: a browser brings a text field's caret
  // into view, not its box. A pointer's focus is left alone, so nothing
  // moves away from under a click.
  lab.addEventListener("focusin", (event) => {
    const control = event.target;
    if (!byKey || !(control instanceof Element)) return;
    clear(control);
    // Firefox brings a text field's caret into view one frame after the
    // focus came to it. A keyboard that has moved on by then (Tab held
    // down, a slow frame) finds the panel scrolled back to the field it
    // left, and the control it is on under the line. So that control is
    // looked at again in each of the next frames, before they are painted,
    // for as long as the keyboard stays on it. A scroll that is still
    // running when the focus arrives (a wheel or Home just before the Tab)
    // cannot be told from the browser's own, and is pulled back as well.
    inFrames(
      SETTLE_FRAMES,
      () => byKey && document.activeElement === control,
      () => clear(control),
      (run) => requestAnimationFrame(run),
    );
  });

  // Runs before the frame is painted in which the line first shows.
  new ResizeObserver(() => {
    const now = foot.getBoundingClientRect().height > 0;
    if (now && !shown) {
      clear(pressed);
      clear(document.activeElement);
    }
    shown = now;
  }).observe(foot);
}

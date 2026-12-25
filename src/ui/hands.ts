// The hands strip: what a person does to the real device with their hands,
// as buttons. Previous, Select and Next are the tap equivalents of swiping
// and tapping the screen; Pat, Shake and Blow are held, like the real
// gestures. A hand the pet would not take right now (a scene that plays to
// its end, a dead screen) shows as resting; it stays in the tab order and
// keeps the focus, so nothing jumps while a scene comes and goes.

import type { Simulator } from "../app/simulator.ts";
import type { Accepts } from "../engine/accepts.ts";
import { PetState } from "../engine/types.ts";
import type { WebHal } from "../hal/types.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { byId } from "./dom.ts";

/**
 * Makes a button report "held" from press to release, by pointer or key,
 * and a click that came with neither as one short press.
 */
function hold(button: HTMLButtonElement, set: (on: boolean) => void): void {
  /** A key press is under way: the click it may end in is that press. */
  let keyed = false;
  function change(on: boolean): void {
    button.setAttribute("aria-pressed", String(on));
    set(on);
  }
  button.addEventListener("pointerdown", (e) => {
    // Capture, so a finger that drifts off the button still ends the hold.
    button.setPointerCapture(e.pointerId);
    change(true);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, () => change(false));
  }
  button.addEventListener("keydown", (e) => {
    if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    keyed = true;
    change(true);
  });
  button.addEventListener("keyup", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    change(false);
    // A browser that clicks on the key's release does so before this runs.
    setTimeout(() => (keyed = false), 0);
  });
  // Assistive technology presses a button with a click alone: no pointer,
  // no key (detail is 0, as for a key's own click). That is the shortest
  // press there is, and holds.ts makes it count.
  button.addEventListener("click", (e) => {
    if (e.detail !== 0 || keyed) return;
    change(true);
    change(false);
  });
  button.addEventListener("blur", () => {
    keyed = false;
    change(false);
  });
  // A long press on a phone would open the context menu mid-hold.
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function initHands(sim: Simulator, hal: WebHal): void {
  const plug = byId("hand-plug", HTMLButtonElement);
  const plugLabel = byId("hand-plug-label", HTMLElement);
  const sound = byId("hand-sound", HTMLButtonElement);
  const soundLabel = byId("hand-sound-label", HTMLElement);

  const hands = byId("hands", HTMLElement);
  const status = byId("hands-status", HTMLElement);
  const prev = byId("hand-prev", HTMLButtonElement);
  const next = byId("hand-next", HTMLButtonElement);
  const select = byId("hand-select", HTMLButtonElement);
  const pat = byId("hand-pat", HTMLButtonElement);
  const shake = byId("hand-shake", HTMLButtonElement);
  const blow = byId("hand-blow", HTMLButtonElement);
  /** Each hand with the word acceptsKey() has for what it does. */
  const takes: readonly [HTMLButtonElement, keyof Accepts][] = [
    [prev, "swipe"],
    [next, "swipe"],
    [select, "tap"],
    [pat, "rub"],
    [shake, "shake"],
    [blow, "blow"],
  ];

  prev.addEventListener("click", () => sim.nav(-1));
  next.addEventListener("click", () => sim.nav(1));
  select.addEventListener("click", () => sim.select());
  hold(pat, (on) => hal.holdPat(on));
  hold(shake, (on) => hal.holdShake(on));
  hold(blow, (on) => hal.holdBlow(on));

  plug.addEventListener("click", () => {
    sim.setPlugged(!simStore.getSnapshot().plugged);
  });
  sound.addEventListener("click", () => {
    sim.setMuted(!simStore.getSnapshot().muted);
  });

  function show(s: SimSnapshot): void {
    const accepts = s.accepts.split(" ");
    for (const [button, kind] of takes) {
      button.setAttribute("aria-disabled", String(!accepts.includes(kind)));
    }
    // A dead screen says nothing itself: the strip says what wakes it.
    const dead = s.state === PetState.Dead;
    hands.toggleAttribute("data-dead", dead);
    status.hidden = !dead;
    plugLabel.textContent = s.plugged ? "Unplug" : "Plug in";
    sound.setAttribute("aria-pressed", String(!s.muted));
    soundLabel.textContent = s.muted ? "Sound off" : "Sound on";
  }
  simStore.subscribe(show);
  show(simStore.getSnapshot());
}

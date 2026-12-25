// The hands strip: what a person does to the real device with their hands,
// as buttons. Previous, Select and Next are the tap equivalents of swiping
// and tapping the screen; Pat, Shake and Blow are held, like the real
// gestures.

import type { Simulator } from "../app/simulator.ts";
import type { WebHal } from "../hal/types.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { byId } from "./dom.ts";

/** Makes a button report "held" from press to release, by pointer or key. */
function hold(button: HTMLButtonElement, set: (on: boolean) => void): void {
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
    change(true);
  });
  button.addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "Enter") change(false);
  });
  button.addEventListener("blur", () => change(false));
  // A long press on a phone would open the context menu mid-hold.
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function initHands(sim: Simulator, hal: WebHal): void {
  const plug = byId("hand-plug", HTMLButtonElement);
  const plugLabel = byId("hand-plug-label", HTMLElement);
  const sound = byId("hand-sound", HTMLButtonElement);
  const soundLabel = byId("hand-sound-label", HTMLElement);

  byId("hand-prev", HTMLButtonElement).addEventListener("click", () => {
    sim.nav(-1);
  });
  byId("hand-next", HTMLButtonElement).addEventListener("click", () => {
    sim.nav(1);
  });
  byId("hand-select", HTMLButtonElement).addEventListener("click", () => {
    sim.select();
  });
  hold(byId("hand-pat", HTMLButtonElement), (on) => hal.holdPat(on));
  hold(byId("hand-shake", HTMLButtonElement), (on) => hal.holdShake(on));
  hold(byId("hand-blow", HTMLButtonElement), (on) => hal.holdBlow(on));

  plug.addEventListener("click", () => {
    sim.setPlugged(!simStore.getSnapshot().plugged);
  });
  sound.addEventListener("click", () => {
    sim.setMuted(!simStore.getSnapshot().muted);
  });

  function show(s: SimSnapshot): void {
    plugLabel.textContent = s.plugged ? "Unplug" : "Plug in";
    sound.setAttribute("aria-pressed", String(!s.muted));
    soundLabel.textContent = s.muted ? "Sound off" : "Sound on";
  }
  simStore.subscribe(show);
  show(simStore.getSnapshot());
}

// The page's one module script: builds the hardware adapter over the device
// markup, starts the simulator, and mirrors its snapshot onto the page (who
// is home, the flip, the plug, the charge LED, the spoken caption). Which
// panel stands beside the device is CSS's business: it reads data-adopted
// (set here), data-lab (set here) and data-creator (set by creator.ts).

import { createSimulator } from "../app/simulator.ts";
import { PetState } from "../engine/types.ts";
import { createWebHal } from "../hal/webHal.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { initCreator } from "./creator.ts";
import { byId, rest, resting } from "./dom.ts";
import { initHands } from "./hands.ts";
import { initLab } from "./lab.ts";

const bezel = byId("bezel", HTMLElement);
const screen = byId("screen", HTMLElement);
const port = byId("port", HTMLButtonElement);
const live = byId("caption-live", HTMLElement);
const deadNotes = [...document.querySelectorAll<HTMLElement>(".dead-note")];
const side = byId("side", HTMLElement);
const toggle = byId("lab-toggle", HTMLButtonElement);
const header = byId("top", HTMLElement);
const stage = byId("stage", HTMLElement);
const slot = byId("device-slot", HTMLElement);

const hal = createWebHal({
  screen,
  canvas: byId("matrix", HTMLCanvasElement),
  glow: byId("glow", HTMLCanvasElement),
  bezel,
  device: byId("device", HTMLElement),
  slot,
});
const sim = createSimulator(hal);

// Browsers start audio only from a gesture; the first one anywhere will do.
function unlock(): void {
  hal.unlockAudio();
  window.removeEventListener("pointerdown", unlock);
  window.removeEventListener("keydown", unlock);
}
window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", unlock);

// ---- The lab opens when asked, and the URL hash keeps it open ----

// Closed until its button is pressed: a first-time player meets the pet,
// not a panel of overrides. A link ending in #lab opens with it.
function labOpen(): boolean {
  return location.hash === "#lab";
}

function applyLab(): void {
  const open = labOpen();
  document.body.dataset.lab = open ? "1" : "0";
  toggle.setAttribute("aria-expanded", String(open));
}

function setLab(open: boolean): void {
  history.replaceState(
    null,
    "",
    open ? "#lab" : location.pathname + location.search,
  );
  applyLab();
}

toggle.addEventListener("click", () => setLab(!labOpen()));
window.addEventListener("hashchange", applyLab);
applyLab();

// ---- The panel beside the device, and what sticks above it ----

/** Which panel CSS shows beside the device, read off the same attributes. */
function panel(): "creator" | "lab" | "none" {
  const data = document.body.dataset;
  if (data.adopted === "0" || data.creator === "1") return "creator";
  return data.adopted === "1" && data.lab === "1" ? "lab" : "none";
}

/**
 * On a stacked page the device stays in view above the panel (and the
 * header with it, while the lab is open). Their height is where a control
 * scrolled into view has to stop: CSS reads it as --sticky-h.
 */
function measureSticky(): void {
  let height = 0;
  for (const el of [header, stage, slot]) {
    if (getComputedStyle(el).position === "sticky") height += el.offsetHeight;
  }
  document.documentElement.style.setProperty("--sticky-h", `${height}px`);
}

let shown = panel();
new MutationObserver(() => {
  measureSticky();
  const now = panel();
  if (now === shown) return;
  shown = now;
  // Another panel starts at its top, wherever the last one was left: the
  // side column where it scrolls on its own, and the page, which scrolls
  // when it is stacked and in any window too low for the device, so the
  // device is back in view for what the panel changes on it.
  side.scrollTop = 0;
  window.scrollTo(0, 0);
}).observe(document.body, {
  attributes: true,
  attributeFilter: ["data-adopted", "data-creator", "data-lab"],
});
const sizes = new ResizeObserver(measureSticky);
for (const el of [header, stage, slot]) sizes.observe(el);
measureSticky();

// ---- The device follows the snapshot ----

port.addEventListener("click", () => {
  if (resting(port)) return;
  sim.setPlugged(!simStore.getSnapshot().plugged);
});

function led(s: SimSnapshot): string {
  if (!s.plugged) return "off";
  return s.battery >= 100 ? "full" : "charging";
}

function show(s: SimSnapshot): void {
  document.body.dataset.adopted = s.adopted ? "1" : "0";
  bezel.dataset.flip = s.flip ? "1" : "0";
  bezel.dataset.plugged = s.plugged ? "1" : "0";
  bezel.dataset.led = led(s);
  // CSS shows the screen as pressable only while a tap or a rub would be
  // taken.
  bezel.dataset.accepts = s.accepts;
  // A dead screen says nothing: the cable under the port stands out, and
  // the line's copies beside the device are there for a window that
  // shows one (bench.css says which).
  const dead = s.state === PetState.Dead;
  bezel.toggleAttribute("data-dead", dead);
  for (const note of deadNotes) note.hidden = !dead;
  // No cable lies ready before somebody lives here.
  rest(port, !s.adopted);
  port.setAttribute(
    "aria-label",
    s.plugged ? "Unplug the USB-C cable" : "Plug in the USB-C cable",
  );
  if (live.textContent !== s.caption) live.textContent = s.caption;
}

simStore.subscribe(show);
show(simStore.getSnapshot());

const creator = initCreator(sim, screen);
initHands(sim, hal);
// A factory reset leaves the page as a first launch has it: the lab shut,
// the creator at its first starter, the keyboard at the creator's top.
initLab(sim, hal, () => {
  setLab(false);
  creator.reset();
});

// The tab may never come back: keep what the pet has become.
window.addEventListener("pagehide", () => sim.save());

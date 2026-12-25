// The page's one module script: builds the hardware adapter over the device
// markup, starts the simulator, and mirrors its snapshot onto the page (who
// is home, the flip, the plug, the charge LED, the spoken caption).

import { createSimulator } from "../app/simulator.ts";
import { createWebHal } from "../hal/webHal.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { initAdopt } from "./adopt.ts";
import { byId } from "./dom.ts";
import { initHands } from "./hands.ts";
import { initLab } from "./lab.ts";

const bezel = byId("bezel", HTMLElement);
const screen = byId("screen", HTMLElement);
const port = byId("port", HTMLButtonElement);
const live = byId("caption-live", HTMLElement);
const side = byId("side", HTMLElement);
const toggle = byId("lab-toggle", HTMLButtonElement);

const hal = createWebHal({
  screen,
  canvas: byId("matrix", HTMLCanvasElement),
  glow: byId("glow", HTMLCanvasElement),
  bezel,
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

// ---- The lab's open state lives in the URL hash, so a link keeps it ----

const wide = window.matchMedia("(min-width: 68.75rem)");
const stacked = window.matchMedia("(max-width: 56.24rem)");

function labOpen(): boolean {
  if (location.hash === "#lab") return true;
  if (location.hash === "#nolab") return false;
  return wide.matches;
}

function applyLab(): void {
  const open = labOpen();
  document.body.dataset.lab = open ? "1" : "0";
  toggle.setAttribute("aria-expanded", String(open));
}

toggle.addEventListener("click", () => {
  const open = !labOpen();
  history.replaceState(null, "", open ? "#lab" : "#nolab");
  applyLab();
  // Stacked under the device, a lab that opens off screen looks like nothing
  // happened.
  if (open && stacked.matches) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    side.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
});
window.addEventListener("hashchange", applyLab);
wide.addEventListener("change", applyLab);
applyLab();

// ---- The device follows the snapshot ----

port.addEventListener("click", () => {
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
  port.setAttribute(
    "aria-label",
    s.plugged ? "Unplug the USB-C cable" : "Plug in the USB-C cable",
  );
  if (live.textContent !== s.caption) live.textContent = s.caption;
}

simStore.subscribe(show);
show(simStore.getSnapshot());

initAdopt(sim, screen);
initHands(sim, hal);
initLab(sim, hal);

// The tab may never come back: keep what the pet has become.
window.addEventListener("pagehide", () => sim.save());

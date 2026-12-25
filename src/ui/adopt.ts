// The adoption form: draws the example pets, previews every choice on the
// device as it is made, and moves the pet in on submit.

import type { Simulator } from "../app/simulator.ts";
import { composePet } from "../engine/draw/pet.ts";
import { EXAMPLES, type Example } from "../engine/looks.ts";
import { hexOf } from "../engine/palette.ts";
import { PX, PetState } from "../engine/types.ts";
import { simStore } from "../store/simStore.ts";
import { byId } from "./dom.ts";

/** Canvas pixels per pet pixel; CSS shows the canvas at half that. */
const ZOOM = 4;

function drawPortrait(canvas: HTMLCanvasElement, ex: Example): void {
  const pet = composePet(ex.look, "happy", "stand");
  canvas.width = pet.w * ZOOM;
  canvas.height = pet.h * ZOOM;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let y = 0; y < pet.h; y++) {
    for (let x = 0; x < pet.w; x++) {
      const code = pet.data[y * pet.w + x] ?? PX.Clear;
      if (code === PX.Clear) continue;
      ctx.fillStyle = hexOf(code);
      ctx.fillRect(x * ZOOM, y * ZOOM, ZOOM, ZOOM);
    }
  }
}

export function initAdopt(sim: Simulator, screen: HTMLElement): void {
  const form = byId("adopt", HTMLFormElement);
  const name = byId("pet-name", HTMLInputElement);
  const error = byId("pet-name-error", HTMLElement);
  const radios = [
    ...form.querySelectorAll<HTMLInputElement>('input[name="look"]'),
  ];

  for (const canvas of form.querySelectorAll<HTMLCanvasElement>(
    "canvas[data-portrait]",
  )) {
    const ex = EXAMPLES.find((e) => e.id === canvas.dataset.portrait);
    if (ex) drawPortrait(canvas, ex);
  }

  function picked(): Example | undefined {
    const id = radios.find((r) => r.checked)?.value;
    return EXAMPLES.find((e) => e.id === id) ?? EXAMPLES[0];
  }

  function setError(text: string): void {
    error.textContent = text;
    if (text) name.setAttribute("aria-invalid", "true");
    else name.removeAttribute("aria-invalid");
  }

  function preview(): void {
    const ex = picked();
    if (!ex) return;
    name.placeholder = ex.name;
    sim.previewAdoption(name.value, ex.look);
  }

  name.addEventListener("input", () => {
    setError("");
    preview();
  });
  for (const radio of radios) radio.addEventListener("change", preview);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ex = picked();
    if (!ex) return;
    const typed = name.value.trim();
    if (sim.adopt(typed === "" ? ex.name : typed, ex.look)) {
      setError("");
      name.value = "";
      // The pet is on the device now; that is where the keys should go.
      screen.focus({ preventScroll: false });
    } else {
      setError("Use letters or digits the screen can show.");
      name.focus();
    }
  });

  // The engine takes a preview only on its adoption screen, which follows
  // the boot card and a goodbye: show the form's choice once it is up.
  let before = simStore.getSnapshot().state;
  simStore.subscribe((s) => {
    if (s.state === PetState.Adopt && before !== PetState.Adopt) preview();
    before = s.state;
  });
  if (before === PetState.Adopt) preview();
}

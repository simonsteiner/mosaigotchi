// The look controls of the creator, as one value: reads a Look out of the
// form and writes one into it, field by field off the engine's table, and
// tells which fields make no difference on the look as it stands (a hat
// colour without a hat).

import { petImage } from "../engine/draw/pet.ts";
import { lookKey } from "../app/lookTrial.ts";
import {
  DEFAULT_LOOK,
  EXAMPLES,
  LOOK_FIELDS,
  cleanLook,
  type Example,
  type Look,
  type LookField,
} from "../engine/looks.ts";
import { controlName } from "./creatorLayout.ts";

type Control = RadioNodeList | HTMLSelectElement;

function control(form: HTMLFormElement, field: LookField): Control | null {
  const item = form.elements.namedItem(controlName(field.key));
  if (item instanceof RadioNodeList || item instanceof HTMLSelectElement) {
    return item;
  }
  return null;
}

/** The look the controls show; a control gone missing takes the default. */
export function readLook(form: HTMLFormElement): Look {
  const raw: Record<string, string> = {};
  for (const field of LOOK_FIELDS) {
    const value = control(form, field)?.value;
    if (value) raw[field.key] = value;
  }
  return cleanLook(raw) ?? { ...DEFAULT_LOOK };
}

/** Sets every control to `look` and the readouts beside the swatches. */
export function writeLook(form: HTMLFormElement, look: Look): void {
  for (const field of LOOK_FIELDS) {
    const c = control(form, field);
    if (c) c.value = look[field.key];
  }
  showValues(form, look);
}

/** The name of the picked colour, beside each swatch field's label. */
export function showValues(form: HTMLFormElement, look: Look): void {
  for (const out of form.querySelectorAll<HTMLElement>("[data-readout]")) {
    const field = LOOK_FIELDS.find((f) => f.key === out.dataset.readout);
    const option = field?.options.find((o) => o.id === look[field.key]);
    out.textContent = option?.label ?? "";
  }
}

function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * The fields no option of which changes the picture of `look`: found by
 * drawing, so it holds for parts and species this file has never heard of.
 */
export function idleFields(look: Look): Set<string> {
  const idle = new Set<string>();
  const now = petImage(look, "neutral", "stand").img.data;
  for (const field of LOOK_FIELDS) {
    const seen = field.options.some((o) => {
      if (o.id === look[field.key]) return false;
      const other = { ...look, [field.key]: o.id } as Look;
      return !same(now, petImage(other, "neutral", "stand").img.data);
    });
    if (!seen && field.options.length > 1) idle.add(field.key);
  }
  return idle;
}

/** Marks the idle fields: dimmed, with a note, but still usable. */
export function showIdle(form: HTMLFormElement, look: Look): void {
  const idle = idleFields(look);
  for (const el of form.querySelectorAll<HTMLElement>("[data-field]")) {
    const off = idle.has(el.dataset.field ?? "");
    el.toggleAttribute("data-idle", off);
    const note = el.querySelector<HTMLElement>(".pick-note");
    if (note) note.hidden = !off;
  }
}

/** The starter pet that looks exactly like `look`, if one does. */
export function starterOf(look: Look): Example | undefined {
  const key = lookKey(look);
  return EXAMPLES.find((ex) => lookKey(ex.look) === key);
}

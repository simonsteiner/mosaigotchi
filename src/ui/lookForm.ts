// The look controls of the creator, as one value: reads a Look out of the
// form and writes one into it, field by field off the engine's table, and
// tells which options make no difference on the look as it stands (a hat
// colour without a hat, a mark the hair covers), so a control that would
// change nothing on the screen says so before it is pressed.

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

/** What a field is called on a look: a plant's skin tone is its pot's. */
export function labelOf(field: LookField, look: Look): string {
  return field.labelOn?.[look.species] ?? field.label;
}

/**
 * The name of the picked colour beside each swatch field's label, and the
 * labels themselves, which follow the species.
 */
export function showValues(form: HTMLFormElement, look: Look): void {
  for (const name of form.querySelectorAll<HTMLElement>("[data-label]")) {
    const field = LOOK_FIELDS.find((f) => f.key === name.dataset.label);
    if (field) name.textContent = labelOf(field, look);
  }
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
 * For every field, the options that would change nothing on the picture
 * of `look` if they were picked now: found by drawing, so it holds for
 * parts and species this file has never heard of.
 */
export function idleOptions(look: Look): Map<string, Set<string>> {
  const idle = new Map<string, Set<string>>();
  const now = petImage(look, "neutral", "stand").img.data;
  for (const field of LOOK_FIELDS) {
    const unseen = new Set<string>();
    for (const o of field.options) {
      if (o.id === look[field.key]) continue;
      const other = { ...look, [field.key]: o.id } as Look;
      if (same(now, petImage(other, "neutral", "stand").img.data)) {
        unseen.add(o.id);
      }
    }
    idle.set(field.key, unseen);
  }
  return idle;
}

/**
 * The fields no option of which changes the picture: those every other
 * option of which is in `options`, the answer of idleOptions().
 */
export function idleFieldsOf(options: Map<string, Set<string>>): Set<string> {
  const idle = new Set<string>();
  for (const field of LOOK_FIELDS) {
    const others = field.options.length - 1;
    if (others > 0 && options.get(field.key)?.size === others) {
      idle.add(field.key);
    }
  }
  return idle;
}

/** What a fold says beside its name when `idle` of its `total` fields are. */
export function foldNote(idle: number, total: number): string {
  if (idle <= 0) return "";
  return idle >= total
    ? "not seen on this look"
    : `${idle} of ${total} not seen`;
}

/** What a single option that changes nothing says of itself. */
const SAME = "Looks the same on this pet";

/** One radio button of a field, marked or cleared. */
function markRadio(input: HTMLInputElement, rests: boolean, say: boolean) {
  const label = input.closest("label");
  if (!label) return;
  label.toggleAttribute("data-idle", rests);
  // In words too, where the field's own note does not say it already: for
  // a screen reader on the button, and on hover for a pill (a colour
  // chip's title is the colour's name).
  if (say) input.setAttribute("aria-description", SAME);
  else input.removeAttribute("aria-description");
  if (!label.classList.contains("pill")) return;
  if (say) label.title = SAME;
  else label.removeAttribute("title");
}

/** One entry of a field's list: the words go into the entry itself. */
function markOption(option: HTMLOptionElement, say: boolean): void {
  const label = (option.dataset.label ??= option.text.trim());
  const text = say ? `${label} (looks the same)` : label;
  if (option.text !== text) option.text = text;
}

/**
 * Marks what changes nothing, still usable: a field with a note, each of
 * its options and any single option elsewhere stepped back, and a fold
 * with the count, so it shows before the fold is opened.
 */
export function showIdle(form: HTMLFormElement, look: Look): void {
  // A form that is not on the page (a pet lives here and the creator is
  // shut) is brought in step when it opens: the drawing is not free.
  if (form.getClientRects().length === 0) return;
  const options = idleOptions(look);
  const idle = idleFieldsOf(options);
  for (const el of form.querySelectorAll<HTMLElement>("[data-field]")) {
    const key = el.dataset.field ?? "";
    const unseen = options.get(key);
    const off = idle.has(key);
    el.toggleAttribute("data-idle", off);
    const note = el.querySelector<HTMLElement>(".pick-note");
    if (note) note.hidden = !off;
    for (const input of el.querySelectorAll<HTMLInputElement>("label input")) {
      const rests = unseen?.has(input.value) ?? false;
      markRadio(input, rests, rests && !off);
    }
    for (const option of el.querySelectorAll("option")) {
      markOption(option, !off && (unseen?.has(option.value) ?? false));
    }
  }
  for (const fold of form.querySelectorAll<HTMLElement>("details")) {
    const note = fold.querySelector<HTMLElement>(".fold-note");
    if (!note) continue;
    const fields = fold.querySelectorAll("[data-field]").length;
    const resting = fold.querySelectorAll("[data-field][data-idle]").length;
    const text = foldNote(resting, fields);
    note.hidden = text === "";
    if (note.textContent !== text) note.textContent = text;
  }
}

/** The starter pet that looks exactly like `look`, if one does. */
export function starterOf(look: Look): Example | undefined {
  const key = lookKey(look);
  return EXAMPLES.find((ex) => lookKey(ex.look) === key);
}

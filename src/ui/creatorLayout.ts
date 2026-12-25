// How the character creator lays out the look table. Nothing here knows a
// field's options: the form is generated from LOOK_FIELDS, so a new part,
// colour or whole field shows up by itself. This only says which fold a
// field sits in and when a list is long enough for a stepper. Shared by
// the page template (CreatorForm.astro) and the script (creator.ts).

import type { LookField } from "../engine/looks.ts";

/** A pick field with this many options or more becomes a stepper. */
export const STEPPER_FROM = 6;

/** Name of a field's control in the form. */
export function controlName(key: string): string {
  return `look-${key}`;
}

export type ControlKind = "swatch" | "pills" | "stepper";

export function controlKind(field: LookField): ControlKind {
  if (field.kind === "swatch") return "swatch";
  return field.options.length >= STEPPER_FROM ? "stepper" : "pills";
}

export interface Fold {
  readonly id: string;
  readonly label: string;
  readonly fields: readonly LookField[];
}

// Keys are plain strings on purpose: a fold may name a field the table does
// not have (yet, or any more) without breaking anything.
const FOLDS: readonly {
  id: string;
  label: string;
  keys: readonly string[];
}[] = [
  {
    id: "body",
    label: "Body",
    keys: ["species", "skin", "build", "mobility"],
  },
  {
    id: "head",
    label: "Hair and face",
    keys: ["hairStyle", "hair", "facialHair", "eyes", "iris", "marks"],
  },
  {
    id: "wear",
    label: "Headwear and gear",
    keys: ["headwear", "accent", "glasses", "hearing", "earrings", "gear"],
  },
  {
    id: "clothes",
    label: "Clothes",
    keys: ["outfit", "top", "legStyle", "legs"],
  },
];

/**
 * The fields in their folds, each fold in the table's own order. A field
 * no fold names lands in a last fold, so it is never lost.
 */
export function foldsOf(fields: readonly LookField[]): Fold[] {
  const out: Fold[] = FOLDS.map((fold) => ({
    id: fold.id,
    label: fold.label,
    fields: fields.filter((f) => fold.keys.includes(f.key)),
  }));
  const rest = fields.filter((f) => !FOLDS.some((s) => s.keys.includes(f.key)));
  if (rest.length > 0) out.push({ id: "more", label: "More", fields: rest });
  return out.filter((fold) => fold.fields.length > 0);
}

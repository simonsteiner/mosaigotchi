// Helpers the two registries (heads.ts, bodies.ts) build their option
// tables with, so a new part or colour shows up in the form by itself.

import type { Ramp } from "../palette.ts";
import type { LookOption } from "../types.ts";

/** Ids that are two words run together, and how a form spells them. */
const SPELLED: Readonly<Record<string, string>> = { darkbrown: "Dark brown" };

/** "charcoal" to "Charcoal", "darkbrown" to "Dark brown". */
export function capital(id: string): string {
  return SPELLED[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** One option per colour of an id-keyed ramp table; the swatch is the fill. */
export function rampOptions(
  table: Readonly<Record<string, Ramp>>,
): LookOption[] {
  return Object.entries(table).map(([id, ramp]) => ({
    id,
    label: capital(id),
    swatch: ramp[1],
  }));
}

/** One option per entry of a parts table that carries its own label. */
export function partOptions(
  table: Readonly<Record<string, { readonly label: string }>>,
): LookOption[] {
  return Object.entries(table).map(([id, entry]) => ({
    id,
    label: entry.label,
  }));
}

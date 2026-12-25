// Trying looks on the pet that lives here. While the creator is open the
// look on the device is a try: the engine goes on as ever (STYLE in the
// device's own menu changes the try too), and the look the pet really has
// waits here until the try is kept or dropped. Pure functions over the
// model, so the rule is tested without a page.

import { LOOK_FIELDS, cleanLook, cleanName } from "../engine/looks.ts";
import { enter } from "../engine/petFsm.ts";
import {
  PetState,
  type Effect,
  type Look,
  type PetModel,
} from "../engine/types.ts";

/** The pet's real look while another is tried on; null when none is. */
export interface LookTrial {
  kept: Look | null;
}

/** The look as one string, to tell two looks apart. */
export function lookKey(look: Look): string {
  return LOOK_FIELDS.map((f) => look[f.key]).join("|");
}

export function createTrial(): LookTrial {
  return { kept: null };
}

/** Somebody lives here: named, past the adoption screen, and not gone. */
export function isHome(m: PetModel): boolean {
  return m.name !== "" && m.state !== PetState.Adopt && !m.left;
}

/**
 * Puts `look` on the pet for as long as the try lasts: its needs and its
 * scene go on untouched. One exception: the device's own menu, which
 * would wait there for seconds with no pet to be seen, closes when the
 * try starts and whenever a try changes the look. STYLE in that menu
 * stays the owner's to use: picking it is no try. False, and nothing
 * changed, with nobody home or a look the engine does not know.
 */
export function tryLook(
  m: PetModel,
  trial: LookTrial,
  look: Look,
  out: Effect[],
): boolean {
  if (!isHome(m)) return false;
  const clean = cleanLook(look);
  if (!clean) return false;
  const shows = !trial.kept || lookKey(clean) !== lookKey(m.look);
  if (shows && m.state === PetState.Menu) enter(m, PetState.Idle, out);
  trial.kept ??= m.look;
  m.look = clean;
  return true;
}

/**
 * Makes the look on the device the pet's own, whoever put it there. An
 * empty name keeps the name; false, and the try goes on, when the name
 * holds nothing the screen can show.
 */
export function keepLook(
  m: PetModel,
  trial: LookTrial,
  rawName: string,
): boolean {
  if (!isHome(m)) return false;
  if (rawName.trim() !== "") {
    const name = cleanName(rawName);
    if (!name) return false;
    m.name = name;
  }
  trial.kept = null;
  return true;
}

/** Takes the tried look off again. */
export function dropLook(m: PetModel, trial: LookTrial): void {
  if (trial.kept) m.look = trial.kept;
  trial.kept = null;
}

/**
 * The pet as a save should hold it: with its real look while another is
 * tried on, so closing the tab drops the try, and with no name on the
 * adoption screen, which only tries names on.
 */
export function toSave(m: PetModel, trial: LookTrial): PetModel {
  let real = trial.kept ? { ...m, look: trial.kept } : m;
  if (m.state === PetState.Adopt) real = { ...real, name: "" };
  return real;
}

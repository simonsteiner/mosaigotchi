// The list of the pet's art, for the C export: every module of
// src/engine/parts that holds drawings, and from them every part by the
// name of its constant. Explicit on purpose (the engine has no index of
// its own, and the page's bundler and the test runner share no way to list
// a folder): a new art module goes into PART_MODULES, and
// cExporter.test.ts fails with the file's name until it does.

import * as big from "../engine/parts/big.ts";
import * as bodyCat from "../engine/parts/bodyCat.ts";
import * as bodyPlant from "../engine/parts/bodyPlant.ts";
import * as chair from "../engine/parts/chair.ts";
import * as face from "../engine/parts/face.ts";
import * as facial from "../engine/parts/facial.ts";
import * as gear from "../engine/parts/gear.ts";
import * as hair from "../engine/parts/hair.ts";
import * as hair2 from "../engine/parts/hair2.ts";
import * as hair3 from "../engine/parts/hair3.ts";
import * as hair4 from "../engine/parts/hair4.ts";
import * as head from "../engine/parts/head.ts";
import * as legs from "../engine/parts/legs.ts";
import * as limbs from "../engine/parts/limbs.ts";
import * as marks from "../engine/parts/marks.ts";
import * as outfits from "../engine/parts/outfits.ts";
import * as species from "../engine/parts/species.ts";
import * as torso from "../engine/parts/torso.ts";
import * as wear from "../engine/parts/wear.ts";
import * as wear2 from "../engine/parts/wear2.ts";
import type { Part } from "../engine/types.ts";

/** The art modules of src/engine/parts, by file name. */
export const PART_MODULES: Readonly<Record<string, object>> = {
  big,
  bodyCat,
  bodyPlant,
  chair,
  face,
  facial,
  gear,
  hair,
  hair2,
  hair3,
  hair4,
  head,
  legs,
  limbs,
  marks,
  outfits,
  species,
  torso,
  wear,
  wear2,
};

/** True for what part() makes: pixels with an offset from the head. */
export function isPart(v: unknown): v is Part {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Partial<Part>;
  return (
    p.data instanceof Uint8Array &&
    typeof p.w === "number" &&
    typeof p.h === "number" &&
    typeof p.x === "number" &&
    typeof p.y === "number"
  );
}

/**
 * Every part of the pet, by the name of its constant. A module may export
 * other things beside its parts (a table, a helper); those are left out.
 * Two modules must not use one name: cExporter.test.ts checks that.
 */
export const PARTS: Readonly<Record<string, Part>> = Object.fromEntries(
  Object.values(PART_MODULES).flatMap((module) =>
    Object.entries(module).filter((entry): entry is [string, Part] =>
      isPart(entry[1]),
    ),
  ),
);

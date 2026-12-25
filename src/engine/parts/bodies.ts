// The body side of a look: builds, outfits, legs and mobility aids, the
// form fields that pick them, and the stack of parts for one look, pose
// and animation frame. To add a part: draw it in one of the ASCII modules
// beside this file (torso, outfits, limbs, legs, chair, bodyCat,
// bodyPlant) and give it an entry in a table below. heads.ts is the head
// side; bodyPose.ts says what the limbs do in each pose.

import { COLORS, type ColorId } from "../palette.ts";
import { PX, type Layers, type Look, type LookField } from "../types.ts";
import type { Part, PoseId } from "../types.ts";
import * as CAT from "./bodyCat.ts";
import { dressed, flipped, moved, recoloured } from "./bodyOps.ts";
import { leafLayers } from "./bodyLeaves.ts";
import { ARMS, CHAIR_ARMS, STAND_ARMS, STEPS } from "./bodyPose.ts";
import type { ArmId, Point, Sleeve } from "./bodyPose.ts";
import * as CHAIR from "./chair.ts";
import { partOptions, rampOptions } from "./fields.ts";
import * as LEGS from "./legs.ts";
import * as WEAR from "./outfits.ts";
import * as TORSOS from "./torso.ts";

interface Build {
  readonly label: string;
  readonly torso: Part;
  readonly skirt: Part;
  /** How far the shoulders and the hips sit out from the slim build's. */
  readonly arm: number;
  readonly hip: number;
  /** How much lower the hips are than the slim build's. */
  readonly drop: number;
}

export const BUILD = {
  small: {
    label: "Small",
    torso: TORSOS.TORSO_SMALL,
    skirt: WEAR.SKIRT_SMALL,
    arm: -1,
    hip: -1,
    drop: -2,
  },
  slim: {
    label: "Slim",
    torso: TORSOS.TORSO_SLIM,
    skirt: WEAR.SKIRT_SLIM,
    arm: 0,
    hip: 0,
    drop: 0,
  },
  round: {
    label: "Round",
    torso: TORSOS.TORSO_ROUND,
    skirt: WEAR.SKIRT_ROUND,
    arm: 3,
    hip: 2,
    drop: 0,
  },
  broad: {
    label: "Broad",
    torso: TORSOS.TORSO_BROAD,
    skirt: WEAR.SKIRT_BROAD,
    arm: 2,
    hip: 1,
    drop: 0,
  },
} as const satisfies Record<string, Build>;
export type BuildId = keyof typeof BUILD;

interface Outfit {
  readonly label: string;
  readonly sleeve: Sleeve;
  readonly over: Part;
  /** A hem over the hips, in the top colour. */
  readonly hem?: boolean;
}

export const OUTFIT = {
  tee: { label: "Tee", sleeve: "short", over: WEAR.OUTFIT_TEE },
  hoodie: { label: "Hoodie", sleeve: "long", over: WEAR.OUTFIT_HOODIE },
  overalls: { label: "Overalls", sleeve: "short", over: WEAR.OUTFIT_OVERALLS },
  stripes: { label: "Stripes", sleeve: "short", over: WEAR.OUTFIT_STRIPES },
  sweater: { label: "Sweater", sleeve: "long", over: WEAR.OUTFIT_SWEATER },
  shirt: { label: "Shirt", sleeve: "long", over: WEAR.OUTFIT_SHIRT },
  tunic: {
    label: "Tunic",
    sleeve: "short",
    over: WEAR.OUTFIT_TUNIC,
    hem: true,
  },
} as const satisfies Record<string, Outfit>;
export type OutfitId = keyof typeof OUTFIT;

export const LEG_STYLE = {
  trousers: { label: "Trousers" },
  shorts: { label: "Shorts" },
  skirt: { label: "Skirt" },
} as const;
export type LegStyleId = keyof typeof LEG_STYLE;

/**
 * How the pet gets around. Fixed ids; the labels name what is picked, so
 * no option reads as a lack.
 */
export const MOBILITY = {
  none: { label: "On foot" },
  wheelchair: { label: "Wheelchair" },
  prosthesis: { label: "Prosthetic leg" },
} as const;
export type MobilityId = keyof typeof MOBILITY;

/** The body half of a look: one id per field. */
export interface BodyLook {
  build: BuildId;
  outfit: OutfitId;
  /** Top colour (COLORS); a cat's collar, the band on a plant's pot. */
  top: ColorId;
  legStyle: LegStyleId;
  /** Legs colour (palette COLORS). */
  legs: ColorId;
  mobility: MobilityId;
}

export const BODY_FIELDS: readonly LookField[] = [
  { key: "build", label: "Build", kind: "pick", options: partOptions(BUILD) },
  {
    key: "outfit",
    label: "Outfit",
    kind: "pick",
    options: partOptions(OUTFIT),
  },
  {
    key: "top",
    label: "Top colour",
    kind: "swatch",
    options: rampOptions(COLORS),
  },
  {
    key: "legStyle",
    label: "Legs",
    kind: "pick",
    options: partOptions(LEG_STYLE),
  },
  {
    key: "legs",
    label: "Legs colour",
    kind: "swatch",
    options: rampOptions(COLORS),
  },
  {
    key: "mobility",
    label: "Gets around",
    kind: "pick",
    options: partOptions(MOBILITY),
  },
];

// The parts nobody draws twice, made once from the drawn ones.

const fur = (p: Part): Part =>
  recoloured(recoloured(p, PX.Top, PX.Skin), PX.Legs, PX.Skin);

type Side = readonly [left: Part, right: Part];
const BUILDS = Object.keys(BUILD) as BuildId[];
const OUTFITS = Object.keys(OUTFIT) as OutfitId[];

function table<K extends string, V>(keys: readonly K[], of: (k: K) => V) {
  return Object.fromEntries(keys.map((k) => [k, of(k)])) as Record<K, V>;
}

const TORSO = table(BUILDS, (b) =>
  table(OUTFITS, (o) => dressed(BUILD[b].torso, OUTFIT[o].over)),
);
const FUR_TORSO = table(BUILDS, (b) =>
  dressed(dressed(fur(BUILD[b].torso), CAT.CAT_BELLY), CAT.CAT_COLLAR),
);
const HEM = table(BUILDS, (b) => recoloured(BUILD[b].skirt, PX.Legs, PX.Top));

/** Both arms of a pose: [screen left, screen right]. */
const ARM = table(Object.keys(ARMS) as ArmId[], (a) => {
  const sides = (p: Part): Side => [flipped(p), p];
  const of = ARMS[a];
  return {
    short: sides(of.short),
    long: sides(of.long),
    fur: sides(fur(of.long)),
  };
});

/** Both legs: the left is the same drawing under the other hip. */
const pair = (p: Part): Side => [moved(p, 38 - 2 * p.x - p.w, 0), p];
const feet = (p: Part): Side => [flipped(p), p];
const LEG = {
  trousers: pair(LEGS.LEG_TROUSERS),
  shorts: pair(LEGS.LEG_SHORTS),
  bare: pair(LEGS.LEG_BARE),
  fur: pair(fur(LEGS.LEG_TROUSERS)),
  metal: pair(LEGS.LEG_PROSTHESIS),
  metalBare: pair(LEGS.LEG_PROSTHESIS_BARE),
  metalTrousers: pair(LEGS.LEG_PROSTHESIS_TROUSERS),
  metalFur: pair(fur(LEGS.LEG_PROSTHESIS)),
  seatTrousers: pair(LEGS.SEAT_TROUSERS),
  seatShorts: pair(LEGS.SEAT_SHORTS),
  seatBare: pair(LEGS.SEAT_BARE),
  seatFur: pair(fur(LEGS.SEAT_TROUSERS)),
  shoe: feet(LEGS.SHOE),
  paw: feet(LEGS.PAW),
  pylon: feet(LEGS.SHOE_PYLON),
};
const WHEELS: readonly Side[] = [feet(CHAIR.WHEEL_A), feet(CHAIR.WHEEL_B)];
/** A seated foot is this much higher than a standing one. */
const SEAT_FOOT = -2;

export interface BodyLayers extends Layers {
  /** The free hand (screen right), from the head's corner: props go here. */
  hand: Point;
  /**
   * True when the pet is drawn upright and has to be turned over to lie
   * down. A wheelchair user rests in the chair instead.
   */
  turn: boolean;
}

/**
 * Which leg drawing each side gets: [screen left, screen right]. A
 * prosthesis is the right leg, in whatever leg wear the look picked.
 */
function legsOf(look: Look, cat: boolean): readonly [Side, Side] {
  const metal = look.mobility === "prosthesis";
  if (cat) return [LEG.fur, metal ? LEG.metalFur : LEG.fur];
  if (look.legStyle === "trousers") {
    return [LEG.trousers, metal ? LEG.metalTrousers : LEG.trousers];
  }
  if (look.legStyle === "skirt") {
    return [LEG.bare, metal ? LEG.metalBare : LEG.bare];
  }
  return [LEG.shorts, metal ? LEG.metal : LEG.shorts];
}

function seatOf(look: Look, cat: boolean): Side {
  if (cat) return LEG.seatFur;
  if (look.legStyle === "skirt") return LEG.seatBare;
  return look.legStyle === "shorts" ? LEG.seatShorts : LEG.seatTrousers;
}

/**
 * The body's parts in draw order. `back` goes behind the hair's back
 * layer, `front` over it and under the head. `frame` is the step of a two
 * frame cycle (walk, dance); other poses ignore it. Reads the species,
 * which heads.ts fixes: a plant is a pot and leaves whatever else is
 * set, a cat is the same body in fur with a tail.
 */
export function bodyLayers(look: Look, pose: PoseId, frame: 0 | 1): BodyLayers {
  if (look.species === "plant") return leafLayers(pose, frame);
  const cat = look.species === "cat";
  const seated = look.mobility === "wheelchair";
  const b: Build = BUILD[look.build];
  const outfit: Outfit = OUTFIT[look.outfit];
  const back: Part[] = [];
  const front: Part[] = [];
  const foot = cat ? LEG.paw : LEG.shoe;

  if (seated) {
    const wheel = WHEELS[pose === "walk" || pose === "dance" ? frame : 0]!;
    back.push(wheel[0], wheel[1], CHAIR.CHAIR_BACKREST);
    front.push(CHAIR.CHAIR_FRAME);
    const seat = seatOf(look, cat);
    for (const side of [0, 1] as const) {
      const dx = side === 0 ? -b.hip : b.hip;
      front.push(moved(seat[side], dx, 0), moved(foot[side], dx, SEAT_FOOT));
    }
  } else {
    if (cat) back.push(moved(CAT.CAT_TAIL, -b.hip, b.drop));
    const legs = legsOf(look, cat);
    const step = STEPS[pose][frame];
    for (const side of [0, 1] as const) {
      const dx = (side === 0 ? -b.hip : b.hip) + step[side].x;
      const dy = b.drop + step[side].y;
      const metal = side === 1 && look.mobility === "prosthesis";
      const shoe = metal ? LEG.pylon : foot;
      front.push(moved(legs[side][side], dx, dy), moved(shoe[side], dx, dy));
    }
  }
  if (!cat && look.legStyle === "skirt") front.push(b.skirt);
  front.push(cat ? FUR_TORSO[look.build] : TORSO[look.build][look.outfit]);
  if (!cat && outfit.hem) front.push(HEM[look.build]);

  const arms = (seated ? CHAIR_ARMS : STAND_ARMS)[pose][frame];
  const sleeve = cat ? "fur" : outfit.sleeve;
  front.push(moved(ARM[arms[0]][sleeve][0], -b.arm, 0));
  front.push(moved(ARM[arms[1]][sleeve][1], b.arm, 0));
  const hand = ARMS[arms[1]].hand;
  return {
    back,
    front,
    hand: { x: hand.x + b.arm, y: hand.y },
    turn: pose === "lie" && !seated,
  };
}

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
import { leavesOf } from "./bodyLeaves.ts";
import { dressed, flipped, moved, recoloured, rowsOf } from "./bodyOps.ts";
import * as PLANT from "./bodyPlant.ts";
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
  /** What a plant has for a torso. */
  readonly pot: Part;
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
    pot: PLANT.POT_SMALL,
    skirt: WEAR.SKIRT_SMALL,
    arm: -1,
    hip: -1,
    drop: -2,
  },
  slim: {
    label: "Slim",
    torso: TORSOS.TORSO_SLIM,
    pot: PLANT.POT_SLIM,
    skirt: WEAR.SKIRT_SLIM,
    arm: 0,
    hip: 0,
    drop: 0,
  },
  round: {
    label: "Round",
    torso: TORSOS.TORSO_ROUND,
    pot: PLANT.POT_ROUND,
    skirt: WEAR.SKIRT_ROUND,
    arm: 3,
    hip: 2,
    drop: 0,
  },
  broad: {
    label: "Broad",
    torso: TORSOS.TORSO_BROAD,
    pot: PLANT.POT_BROAD,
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
  /** Worn on bare fur or bare clay: no sleeves, no cloth under it. */
  readonly bare?: boolean;
}

/** The cat's neckerchief on a person: over a top, so in the accent colour. */
const KERCHIEF = recoloured(CAT.CAT_COLLAR, PX.Top, PX.Accent);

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
  kerchief: {
    label: "Neckerchief",
    sleeve: "short",
    over: KERCHIEF,
    bare: true,
  },
} as const satisfies Record<string, Outfit>;
export type OutfitId = keyof typeof OUTFIT;

export const LEG_STYLE = {
  trousers: { label: "Trousers" },
  shorts: { label: "Shorts" },
  skirt: { label: "Skirt" },
  socks: { label: "Knee socks" },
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
  /** Top colour (COLORS), of the neckerchief too when that is all it wears. */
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
/** A cat in nothing but its neckerchief. */
const FUR_TORSO = table(BUILDS, (b) =>
  dressed(dressed(fur(BUILD[b].torso), CAT.CAT_BELLY), CAT.CAT_COLLAR),
);
/**
 * What a plant wears: cloth round its pot, from under the lip down to a
 * strip of bare clay at the foot. A pot has its neck under the lip, so an
 * outfit sits lower on it than on a torso. The neckerchief is tied to the
 * clay itself.
 */
const POT_CLOTH = [36, 41] as const;
const POT_NECK = 4;
const POT_WEAR = table(BUILDS, (b) =>
  table(OUTFITS, (o) => {
    const { pot } = BUILD[b];
    const outfit: Outfit = OUTFIT[o];
    if (outfit.bare) return [dressed(pot, moved(CAT.CAT_COLLAR, 0, POT_NECK))];
    const cloth = recoloured(rowsOf(pot, ...POT_CLOTH), PX.Tone, PX.Top);
    return [pot, dressed(cloth, moved(outfit.over, 0, POT_NECK))];
  }),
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
  metalSocks: pair(LEGS.LEG_PROSTHESIS_SOCKS),
  socks: pair(LEGS.LEG_SOCKS),
  socksBare: pair(LEGS.LEG_SOCKS_BARE),
  seatTrousers: pair(LEGS.SEAT_TROUSERS),
  seatShorts: pair(LEGS.SEAT_SHORTS),
  seatBare: pair(LEGS.SEAT_BARE),
  seatFur: pair(fur(LEGS.SEAT_TROUSERS)),
  seatSocks: pair(LEGS.SEAT_SOCKS),
  seatSocksBare: pair(LEGS.SEAT_SOCKS_BARE),
  shoe: feet(LEGS.SHOE),
  paw: feet(LEGS.PAW),
  pawSock: feet(recoloured(LEGS.PAW, PX.Tone, PX.Legs)),
  roots: feet(PLANT.ROOTS),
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
function legsOf(look: Look): readonly [Side, Side] {
  const metal = look.mobility === "prosthesis";
  const human = look.species === "human";
  switch (look.legStyle) {
    case "trousers":
      return [LEG.trousers, metal ? LEG.metalTrousers : LEG.trousers];
    case "shorts":
      return [LEG.shorts, metal ? LEG.metal : LEG.shorts];
    case "skirt": {
      // Fur and stems go without the white socks.
      const bare = human ? LEG.bare : LEG.fur;
      return [bare, metal ? LEG.metalBare : bare];
    }
    case "socks": {
      if (human) return [LEG.socks, metal ? LEG.metalSocks : LEG.socks];
      return [LEG.socksBare, metal ? LEG.metalBare : LEG.socksBare];
    }
  }
}

function seatOf(look: Look): Side {
  const human = look.species === "human";
  switch (look.legStyle) {
    case "trousers":
      return LEG.seatTrousers;
    case "shorts":
      return LEG.seatShorts;
    case "skirt":
      return human ? LEG.seatBare : LEG.seatFur;
    case "socks":
      return human ? LEG.seatSocks : LEG.seatSocksBare;
  }
}

/** A person's shoes, a cat's paws (in the sock, if it wears one), roots. */
function footOf(look: Look): Side {
  if (look.species === "plant") return LEG.roots;
  if (look.species === "human") return LEG.shoe;
  return look.legStyle === "socks" ? LEG.pawSock : LEG.paw;
}

/** A tunic ends this much above a skirt, so what is under it still shows. */
const HEM_LIFT = -3;

/** How much higher than slim hips a pot ends, whatever its build. */
const POT_DROP = -1;

/** Between the legs and the arms: the torso, or the pot, and its hem. */
function torsoOf(look: Look, b: Build, drop: number): Part[] {
  const outfit: Outfit = OUTFIT[look.outfit];
  const out: Part[] = [];
  // A skirt is drawn where its own build's hips are.
  const lift = drop - b.drop;
  if (look.legStyle === "skirt") out.push(moved(b.skirt, 0, lift));
  if (look.species === "plant") out.push(...POT_WEAR[look.build][look.outfit]);
  else if (look.species === "cat" && outfit.bare) {
    out.push(FUR_TORSO[look.build]);
  } else out.push(TORSO[look.build][look.outfit]);
  if (outfit.hem) out.push(moved(HEM[look.build], 0, lift + HEM_LIFT));
  return out;
}

/** The arms of a pose, or a plant's leaves, and where the free hand is. */
function armsOf(
  look: Look,
  pose: PoseId,
  frame: 0 | 1,
): { left: Part; right: Part; hand: Point } {
  if (look.species === "plant") {
    const { left, right, tip } = leavesOf(pose, frame);
    return { left, right, hand: tip };
  }
  const seated = look.mobility === "wheelchair";
  const arms = (seated ? CHAIR_ARMS : STAND_ARMS)[pose][frame];
  const outfit: Outfit = OUTFIT[look.outfit];
  const furry = look.species === "cat" && outfit.bare;
  const sleeve = furry ? "fur" : outfit.sleeve;
  return {
    left: ARM[arms[0]][sleeve][0],
    right: ARM[arms[1]][sleeve][1],
    hand: ARMS[arms[1]].hand,
  };
}

/**
 * The body's parts in draw order. `back` goes behind the hair's back
 * layer, `front` over it and under the head. `frame` is the step of a two
 * frame cycle (walk, dance); other poses ignore it. Reads the species,
 * which heads.ts fixes. Every species wears every outfit and leg wear and
 * gets around in every way: a cat has paws and a tail to it, a plant a pot
 * for a torso, leaves for arms and roots for feet.
 */
export function bodyLayers(look: Look, pose: PoseId, frame: 0 | 1): BodyLayers {
  const seated = look.mobility === "wheelchair";
  const b: Build = BUILD[look.build];
  const drop = look.species === "plant" ? POT_DROP : b.drop;
  const back: Part[] = [];
  const front: Part[] = [];
  const foot = footOf(look);

  if (seated) {
    const wheel = WHEELS[pose === "walk" || pose === "dance" ? frame : 0]!;
    back.push(wheel[0], wheel[1], CHAIR.CHAIR_BACKREST);
    front.push(CHAIR.CHAIR_FRAME);
    const seat = seatOf(look);
    for (const side of [0, 1] as const) {
      const dx = side === 0 ? -b.hip : b.hip;
      front.push(moved(seat[side], dx, 0), moved(foot[side], dx, SEAT_FOOT));
    }
  } else {
    if (look.species === "cat") back.push(moved(CAT.CAT_TAIL, -b.hip, drop));
    const legs = legsOf(look);
    const step = STEPS[pose][frame];
    for (const side of [0, 1] as const) {
      const dx = (side === 0 ? -b.hip : b.hip) + step[side].x;
      const dy = drop + step[side].y;
      const metal = side === 1 && look.mobility === "prosthesis";
      const shoe = metal ? LEG.pylon : foot;
      front.push(moved(legs[side][side], dx, dy), moved(shoe[side], dx, dy));
    }
  }
  const torso = torsoOf(look, b, drop);
  const arms = armsOf(look, pose, frame);
  const sides = [moved(arms.left, -b.arm, 0), moved(arms.right, b.arm, 0)];
  // Arms hang over the torso; leaves grow out from behind the pot's lip.
  if (look.species === "plant") front.push(...sides, ...torso);
  else front.push(...torso, ...sides);
  return {
    back,
    front,
    hand: { x: arms.hand.x + b.arm, y: arms.hand.y },
    turn: pose === "lie" && !seated,
  };
}

// The head side of a look: which parts a head can be built from, the form
// fields that pick them, and the stack of parts for one look and face.
// To add a part: draw it in one of the ASCII modules beside this file and
// give it an entry (id and label) in the table below; the form, cleanLook
// and randomLook follow by themselves. A new module with art also goes
// into PART_MODULES in hal/artIndex.ts, and a part's name is unique
// across all modules. bodies.ts is the body side.

import { COLORS, HAIR_COLORS, IRIS, SKIN } from "../palette.ts";
import type { ColorId, HairColorId, IrisId, SkinId } from "../palette.ts";
import type { FaceId, Layers, LookField, Part } from "../types.ts";
import * as F from "./face.ts";
import * as FACIAL from "./facial.ts";
import { capital, partOptions, rampOptions } from "./fields.ts";
import * as GEAR from "./gear.ts";
import * as HAIRS from "./hair.ts";
import * as HAIRS2 from "./hair2.ts";
import * as HAIRS3 from "./hair3.ts";
import * as HAIRS4 from "./hair4.ts";
import * as HEADS from "./head.ts";
import { below, pinched, shaded, shifted, trimmed } from "./headOps.ts";
import * as MARK from "./marks.ts";
import * as CAT from "./species.ts";
import * as WEAR from "./wear.ts";
import * as WEAR2 from "./wear2.ts";

/** The head's box: every part offset counts from its top left corner. */
export const HEAD_W = 38;
export const HEAD_H = 32;
/** Points on the head, from that corner: its centre and the mouth. */
export const HEAD_CX = 19;
export const HEAD_CY = 16;
export const MOUTH_X = 19;
export const MOUTH_Y = 23;

/** Fixed: the body side reads them too. */
export const SPECIES = {
  human: { label: "Human" },
  cat: { label: "Cat" },
  plant: { label: "Plant" },
} as const;
export type SpeciesId = keyof typeof SPECIES;

interface Hair {
  readonly label: string;
  /** Behind head and body. */
  readonly back?: Part;
  /** Over the shoulders, behind the head. */
  readonly mid?: Part;
  /** Over the face. */
  readonly front?: Part;
  /** Rows the crown stands above the head: a small cap rides up on it. */
  readonly crown?: number;
  /** Pokes out through a hat that would cut hair off at its rim. */
  readonly pokes?: boolean;
}

export const HAIR = {
  none: { label: "None" },
  buzz: { label: "Buzz cut", front: HAIRS3.BUZZ },
  crop: { label: "Crop", front: HAIRS2.CROP },
  curls: { label: "Curls", front: HAIRS2.CURLS, crown: 3 },
  waves: {
    label: "Waves",
    back: HAIRS3.WAVES_BACK,
    front: HAIRS3.WAVES_FRONT,
    crown: 3,
  },
  afro: {
    label: "Afro",
    back: HAIRS.AFRO_BACK,
    front: HAIRS.AFRO_FRONT,
    crown: 7,
  },
  puffs: { label: "Puffs", back: HAIRS4.PUFFS_BACK, front: HAIRS4.PUFFS_FRONT },
  locs: {
    label: "Locs",
    mid: HAIRS2.LOCS_MID,
    front: HAIRS2.LOCS_FRONT,
    crown: 1,
  },
  braids: {
    label: "Braids",
    mid: HAIRS4.BRAIDS_MID,
    front: HAIRS4.BRAIDS_FRONT,
    crown: 1,
  },
  bob: {
    label: "Bob",
    back: HAIRS3.BOB_BACK,
    front: HAIRS3.BOB_FRONT,
    crown: 2,
  },
  long: {
    label: "Long",
    back: HAIRS.LONG_BACK,
    front: HAIRS.LONG_FRONT,
    crown: 2,
  },
  bun: { label: "Bun", front: HAIRS2.BUN },
  sprout: { label: "Sprout", front: HAIRS2.SPROUT, pokes: true },
} as const satisfies Record<string, Hair>;
export type HairStyleId = keyof typeof HAIR;

/** The open eyes a look has; faces that shut or change them are shared. */
export const EYES = {
  round: { label: "Round", part: F.EYES_ROUND },
  relaxed: { label: "Relaxed", part: F.EYES_RELAXED },
  oval: { label: "Oval", part: F.EYES_OVAL },
  small: { label: "Small", part: F.EYES_SMALL },
} as const;
export type EyesId = keyof typeof EYES;

interface Headwear {
  readonly label: string;
  readonly parts: readonly Part[];
  /**
   * What happens to the hair: left alone when absent, taken in when
   * "hide", or cut off above this row of the head (the hat's rim).
   */
  readonly hair?: number | "hide";
  /** Sits on top of the hair, however high that stands. */
  readonly rides?: boolean;
  /**
   * Cloth over the ears: earrings and a cat's ears are under it, and a
   * hearing device only shows as the shape it gives the cloth.
   */
  readonly wraps?: boolean;
  /** Pulled down over a hearing device: the hat hides what it covers. */
  readonly covers?: boolean;
}

export const HEADWEAR = {
  none: { label: "None", parts: [] },
  hijab: { label: "Hijab", parts: [WEAR.HIJAB], hair: "hide", wraps: true },
  turban: {
    label: "Turban",
    parts: [WEAR.TURBAN],
    hair: "hide",
    covers: true,
  },
  beanie: { label: "Beanie", parts: [WEAR.BEANIE], hair: 9, covers: true },
  cap: { label: "Cap", parts: [WEAR2.CAP], hair: 10, covers: true },
  wrap: { label: "Head wrap", parts: [WEAR2.WRAP], hair: 9, covers: true },
  kippah: { label: "Kippah", parts: [WEAR2.KIPPAH], rides: true },
  headband: { label: "Headband", parts: [WEAR2.HEADBAND] },
} as const satisfies Record<string, Headwear>;
export type HeadwearId = keyof typeof HEADWEAR;

interface Extra {
  readonly label: string;
  readonly parts: readonly Part[];
}

export const FACIAL_HAIR = {
  none: { label: "None", parts: [] },
  stubble: { label: "Stubble", parts: [FACIAL.STUBBLE] },
  moustache: { label: "Moustache", parts: [FACIAL.MOUSTACHE] },
  beard: { label: "Short beard", parts: [FACIAL.BEARD_SHORT] },
  full: { label: "Full beard", parts: [FACIAL.BEARD_FULL] },
} as const satisfies Record<string, Extra>;
export type FacialHairId = keyof typeof FACIAL_HAIR;

/** A part worn on the ears, fitted to each kind of head. */
interface EarPart {
  readonly label: string;
  /** On a human's ears, which stand out at the sides. */
  readonly parts: readonly Part[];
  /** On a cat's ears, which stand on top. */
  readonly cat: readonly Part[];
  /** On the edge of a head without ears. */
  readonly plain: readonly Part[];
  /** What a cloth over the ears lets show. */
  readonly under: readonly Part[];
}

const NO_EARS = { parts: [], cat: [], plain: [], under: [] };
/** Rows from a human's ear lobe up to the edge of a cat's ear. */
const CAT_EAR = -25;

/** Glasses on a head without ears: the temples end at its edge. */
const fitted = (p: Part): Part[] => [trimmed(p, 2)];

export const GLASSES = {
  none: { label: "None", ...NO_EARS },
  round: {
    label: "Round",
    parts: [GEAR.GLASSES_ROUND],
    cat: fitted(GEAR.GLASSES_ROUND),
    plain: fitted(GEAR.GLASSES_ROUND),
    under: [],
  },
  square: {
    label: "Square",
    parts: [GEAR.GLASSES_SQUARE],
    cat: fitted(GEAR.GLASSES_SQUARE),
    plain: fitted(GEAR.GLASSES_SQUARE),
    under: [],
  },
} as const satisfies Record<string, EarPart>;
export type GlassesId = keyof typeof GLASSES;

export const HEARING = {
  none: { label: "None", ...NO_EARS },
  aid: {
    label: "Hearing aid",
    parts: [GEAR.HEARING_AID],
    cat: [shifted(GEAR.HEARING_AID, -1, -15)],
    plain: [shifted(GEAR.HEARING_AID, -3, 0)],
    under: [GEAR.HEARING_AID_UNDER],
  },
  implant: {
    label: "Cochlear implant",
    parts: [GEAR.IMPLANT],
    cat: [shifted(GEAR.IMPLANT, -3, -3)],
    plain: [shifted(GEAR.IMPLANT, -3, 0)],
    under: [GEAR.IMPLANT_UNDER],
  },
} as const satisfies Record<string, EarPart>;
export type HearingId = keyof typeof HEARING;

interface Mark extends Extra {
  /** Over cheeks and beard: no hair grows on it. */
  readonly over?: boolean;
}

export const MARKS = {
  none: { label: "None", parts: [] },
  // Drawn twice, the second time as shadow: two steps darker than the skin.
  freckles: {
    label: "Freckles",
    parts: [MARK.FRECKLES, shaded(MARK.FRECKLES)],
  },
  mole: { label: "Mole", parts: [MARK.MOLE], over: true },
  vitiligo: { label: "Vitiligo", parts: [MARK.VITILIGO] },
  scar: { label: "Scar", parts: [MARK.SCAR], over: true },
} as const satisfies Record<string, Mark>;
export type MarksId = keyof typeof MARKS;

export const EARRINGS = {
  none: { label: "None", ...NO_EARS },
  studs: {
    label: "Studs",
    parts: [MARK.STUDS],
    cat: [shifted(MARK.STUDS, 0, CAT_EAR)],
    plain: pinched(MARK.STUDS, 3, 0),
    under: [],
  },
  hoops: {
    label: "Hoops",
    parts: [MARK.HOOPS],
    cat: [shifted(MARK.HOOPS, 0, CAT_EAR)],
    plain: pinched(MARK.HOOPS, 3, 0),
    under: [],
  },
} as const satisfies Record<string, EarPart>;
export type EarringsId = keyof typeof EARRINGS;

/** The head half of a look: one id per field. */
export interface HeadLook {
  species: SpeciesId;
  /**
   * A human's skin tone (palette SKIN), a cat's muzzle, belly and paws, the
   * clay of a plant's pot.
   */
  skin: SkinId;
  /** Hair colour (palette HAIR_COLORS); fur or leaves on a cat or plant. */
  hair: HairColorId;
  hairStyle: HairStyleId;
  headwear: HeadwearId;
  /** Colour of the headwear and of trim on some outfits (COLORS). */
  accent: ColorId;
  facialHair: FacialHairId;
  /** The shape of the open eyes. */
  eyes: EyesId;
  glasses: GlassesId;
  hearing: HearingId;
  iris: IrisId;
  marks: MarksId;
  /** In the gear colour. */
  earrings: EarringsId;
  /** Colour of glasses, hearing device, wheel rims, beads (COLORS). */
  gear: ColorId;
}

const skinOptions = Object.entries(SKIN).map(([id, tone], i) => ({
  id,
  label: `Tone ${i + 1}`,
  swatch: tone.ramp[1],
}));

const irisOptions = Object.entries(IRIS).map(([id, c]) => ({
  id,
  label: capital(id),
  swatch: c,
}));

export const HEAD_FIELDS: readonly LookField[] = [
  {
    key: "species",
    label: "Species",
    kind: "pick",
    options: partOptions(SPECIES),
  },
  {
    key: "skin",
    label: "Skin",
    labelOn: { cat: "Muzzle and paws", plant: "Pot" },
    kind: "swatch",
    options: skinOptions,
  },
  {
    key: "hairStyle",
    label: "Hair",
    kind: "pick",
    options: partOptions(HAIR),
  },
  {
    key: "hair",
    label: "Hair colour",
    labelOn: { cat: "Fur colour", plant: "Leaf colour" },
    kind: "swatch",
    options: rampOptions(HAIR_COLORS),
  },
  {
    key: "facialHair",
    label: "Facial hair",
    kind: "pick",
    options: partOptions(FACIAL_HAIR),
  },
  { key: "eyes", label: "Eye shape", kind: "pick", options: partOptions(EYES) },
  { key: "iris", label: "Eye colour", kind: "swatch", options: irisOptions },
  {
    key: "marks",
    label: "Skin marks",
    kind: "pick",
    options: partOptions(MARKS),
  },
  {
    key: "headwear",
    label: "Headwear",
    kind: "pick",
    options: partOptions(HEADWEAR),
  },
  {
    key: "accent",
    label: "Accent colour",
    kind: "swatch",
    options: rampOptions(COLORS),
  },
  {
    key: "glasses",
    label: "Glasses",
    kind: "pick",
    options: partOptions(GLASSES),
  },
  {
    key: "hearing",
    label: "Hearing device",
    kind: "pick",
    options: partOptions(HEARING),
  },
  {
    key: "earrings",
    label: "Earrings",
    kind: "pick",
    options: partOptions(EARRINGS),
  },
  {
    key: "gear",
    label: "Gear colour",
    kind: "swatch",
    options: rampOptions(COLORS),
  },
];

/** What one face is put together from. */
export interface Face {
  /** Eyes of this face only; absent for the look's own open eyes. */
  readonly eyes?: Part;
  /** Drawn over the eyes: a lid, a wet rim, tears. */
  readonly over?: readonly Part[];
  readonly brows?: Part;
  readonly mouth: Part;
  readonly cheeks?: Part;
}

export const FACES: Readonly<Record<FaceId, Face>> = {
  neutral: { brows: F.BROWS_SOFT, mouth: F.MOUTH_SMILE },
  blink: { eyes: HEADS.FACE_BLINK, brows: F.BROWS_SOFT, mouth: F.MOUTH_SMILE },
  happy: { eyes: HEADS.FACE_HAPPY, brows: F.BROWS_HIGH, mouth: F.MOUTH_GRIN },
  sad: { over: [F.WET], brows: F.BROWS_SAD, mouth: F.MOUTH_FROWN },
  cry: {
    eyes: HEADS.FACE_CRY,
    over: [F.TEARS],
    brows: F.BROWS_SAD,
    mouth: F.MOUTH_WAIL,
  },
  dizzy: { eyes: HEADS.FACE_DIZZY, brows: F.BROWS_FLAT, mouth: F.MOUTH_WAVY },
  love: {
    eyes: HEADS.FACE_LOVE,
    brows: F.BROWS_HIGH,
    mouth: F.MOUTH_GRIN,
    cheeks: F.CHEEKS_BIG,
  },
  shock: { eyes: HEADS.FACE_SHOCK, brows: F.BROWS_HIGH, mouth: F.MOUTH_O },
  smug: { over: [F.LID_HALF], brows: F.BROWS_SMUG, mouth: F.MOUTH_SMIRK },
  sleepy: { over: [F.LID_LOW], brows: F.BROWS_SOFT, mouth: F.MOUTH_YAWN },
  chewA: { brows: F.BROWS_SOFT, mouth: F.MOUTH_CHEW_A },
  chewB: { brows: F.BROWS_SOFT, mouth: F.MOUTH_CHEW_B },
  down: { over: [F.LID_LOW], brows: F.BROWS_SAD, mouth: F.MOUTH_FLAT },
};

/** A face with the look's own eyes and the cheeks that suit its glasses. */
export interface LookFace {
  readonly eyes: Part;
  readonly over: readonly Part[];
  readonly brows: Part | null;
  readonly mouth: Part;
  readonly cheeks: Part;
}

export function faceOf(look: HeadLook, face: FaceId): LookFace {
  const f: Face = FACES[face];
  const low = look.glasses !== "none";
  return {
    // "??": a look saved before the field existed has no eye shape.
    eyes: f.eyes ?? EYES[look.eyes ?? "round"].part,
    over: f.over ?? [],
    brows: f.brows ?? null,
    mouth: f.mouth,
    cheeks: f.cheeks ?? (low ? F.CHEEKS_LOW : F.CHEEKS),
  };
}

/** A head in the groups a close-up needs apart; all in draw order. */
export interface HeadStack {
  /** Behind the body. */
  readonly back: Part[];
  /** Under the face: hair behind the head, the head and its marks. */
  readonly under: Part[];
  /** The cheeks of the face; empty for a null face. */
  readonly cheeks: Part[];
  /** Facial hair and marks that part it: over the cheeks, under the mouth. */
  readonly chin: Part[];
  /** Mouth, eyes and what lies on them; empty for a null face. */
  readonly face: Part[];
  /** Over the face: glasses, hair, earrings, headwear, hearing device. */
  readonly over: Part[];
  /** Last of all, so they show over hair and hats. */
  readonly brows: Part[];
}

/** Rows a kippah sinks into hair that stands high: it nests, not perches. */
const NEST = 2;
const NEST_FROM = 5;

/** The drawing of an ear-borne part that fits this look's head. */
function onEars(p: EarPart, look: HeadLook, wrapped: boolean): readonly Part[] {
  if (wrapped) return p.under;
  if (look.species === "human") return p.parts;
  return look.species === "cat" ? p.cat : p.plain;
}

export function headStack(look: HeadLook, face: FaceId | null): HeadStack {
  const hair: Hair = HAIR[look.hairStyle];
  const wear: Headwear = HEADWEAR[look.headwear];
  const wrapped = wear.wraps === true;
  const rim = wear.hair === "hide" ? 99 : (wear.hair ?? -99);
  const add = (list: Part[], p: Part | null | undefined): void => {
    if (p) list.push(p);
  };
  const back: Part[] = [];
  const under: Part[] = [];
  const over: Part[] = [];
  const f = face ? faceOf(look, face) : null;

  add(back, below(hair.back, rim));
  add(under, below(hair.mid, rim));
  // A cat's ears are behind the head, so a hat sits between them.
  if (look.species === "cat" && !wrapped) under.push(CAT.CAT_EARS);
  under.push(look.species === "human" ? HEADS.HEAD : HEADS.HEAD_PLAIN);
  if (look.species === "cat") under.push(CAT.CAT_FACE);
  const mark: Mark = MARKS[look.marks];
  if (!mark.over) under.push(...mark.parts);

  over.push(...onEars(GLASSES[look.glasses], look, false));
  const pokes = hair.pokes === true && wear.hair !== "hide";
  if (!pokes) add(over, below(hair.front, rim));
  // Over the hair, so they show under every style that covers the ears.
  over.push(...onEars(EARRINGS[look.earrings ?? "none"], look, wrapped));
  const hearing = onEars(HEARING[look.hearing], look, wrapped);
  // A hat is pulled over the device; anything else is worn under it.
  if (wear.covers) over.push(...hearing);
  const crown = hair.crown ?? 0;
  const up = wear.rides ? crown - (crown >= NEST_FROM ? NEST : 0) : 0;
  for (const p of wear.parts) over.push(up ? shifted(p, 0, -up) : p);
  if (pokes) add(over, hair.front);
  if (!wear.covers) over.push(...hearing);
  return {
    back,
    under,
    cheeks: f ? [f.cheeks] : [],
    chin: [
      ...FACIAL_HAIR[look.facialHair].parts,
      ...(mark.over ? mark.parts : []),
    ],
    face: f ? [f.mouth, f.eyes, ...f.over] : [],
    over,
    brows: f?.brows ? [f.brows] : [],
  };
}

/**
 * The head's parts in draw order. `back` goes behind the body, `front`
 * over it. A null face leaves eyes, brows, mouth and cheeks off, for a
 * close-up that draws its own. Brows come last, over hair and hats.
 */
export function headLayers(look: HeadLook, face: FaceId | null): Layers {
  const s = headStack(look, face);
  return {
    back: s.back,
    front: [
      ...s.under,
      ...s.cheeks,
      ...s.chin,
      ...s.face,
      ...s.over,
      ...s.brows,
    ],
  };
}

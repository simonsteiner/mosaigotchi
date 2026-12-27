// The fixed 32 colour palette, as it would sit in flash, and the colour
// tables a look picks from by id. Index 0 is "pixel off" (black AMOLED).
// Every material is drawn with three neighbours of one chain (rim light,
// flat fill, shade band), so 32 colours carry six skin tones, the hair
// colours and the outfit colours. The ids below never change (saves hold
// them); the RGB values and the picks inside a ramp may still be tuned.

import type { ColorIndex } from "./types.ts";

export type Rgb = readonly [number, number, number];
/** Palette indices of one material: rim light, flat fill, shade band. */
export type Ramp = readonly [ColorIndex, ColorIndex, ColorIndex];

const hex = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

export const PALETTE: readonly Rgb[] = [
  "#000000", // 0 off
  "#FFFFFF", // 1 white
  "#FFE9D6", // 2 skin chain, lightest
  "#FCCDAA", // 3
  "#F0AE84", // 4
  "#D98C5C", // 5
  "#B86C40", // 6
  "#93502D", // 7
  "#703A22", // 8
  "#4A2412", // 9 skin chain, deepest
  "#6E6A96", // 10 dusk: charcoal light
  "#3A3658", // 11 slate: charcoal
  "#26233A", // 12 night: charcoal dark, still clear of the black screen
  "#D5D9E6", // 13 silver
  "#9EA4BA", // 14 grey
  "#FFE999", // 15 cream
  "#FFC83A", // 16 yellow
  "#F78F2A", // 17 orange
  "#E5503A", // 18 red
  "#A82A45", // 19 crimson
  "#C2F8E2", // 20 foam: pale mint
  "#52DDB0", // 21 mint
  "#1B9A92", // 22 teal
  "#9AD4FF", // 23 sky
  "#3D8BF0", // 24 blue
  "#2B4FB0", // 25 navy
  "#C9B0FF", // 26 lilac
  "#8757E8", // 27 violet
  "#4F339E", // 28 plum
  "#FFC4DA", // 29 rose: pale pink
  "#FF79A8", // 30 pink
  "#7ED24B", // 31 green
].map(hex);

/** A name for every palette index. */
export const C = {
  Off: 0,
  White: 1,
  Skin0: 2,
  Skin1: 3,
  Skin2: 4,
  Skin3: 5,
  Skin4: 6,
  Skin5: 7,
  Skin6: 8,
  Skin7: 9,
  Dusk: 10,
  Slate: 11,
  Night: 12,
  Silver: 13,
  Grey: 14,
  Cream: 15,
  Yellow: 16,
  Orange: 17,
  Red: 18,
  Crimson: 19,
  Foam: 20,
  Mint: 21,
  Teal: 22,
  Sky: 23,
  Blue: 24,
  Navy: 25,
  Lilac: 26,
  Violet: 27,
  Plum: 28,
  Rose: 29,
  Pink: 30,
  Green: 31,
} as const satisfies Record<string, ColorIndex>;

export function rgbOf(index: number): Rgb {
  return PALETTE[index & 31] ?? [0, 0, 0];
}

/** "#rrggbb" for canvas and CSS. */
export function hexOf(index: number): string {
  const [r, g, b] = rgbOf(index);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/** RGB565, the pixel format of the device's display driver. */
export function rgb565Of(index: number): number {
  const [r, g, b] = rgbOf(index);
  return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}

/** A skin tone: its ramp and the feature colours that suit it. */
export interface SkinTone {
  readonly ramp: Ramp;
  /** Brows and closed mouths (sprite code Line). */
  readonly line: ColorIndex;
  /** Cheeks (sprite code Blush). */
  readonly blush: ColorIndex;
}

/**
 * Six tones, light to deep: neighbours of the eight step skin chain. The
 * line goes from soft brown on light skin to ink on deep skin, the blush
 * from pink to berry, so brows, a blink and a smile read on every tone.
 */
export const SKIN = {
  s1: { ramp: [2, 3, 4], line: C.Skin5, blush: C.Pink },
  s2: { ramp: [3, 4, 5], line: C.Skin6, blush: C.Pink },
  s3: { ramp: [4, 5, 6], line: C.Skin7, blush: C.Red },
  s4: { ramp: [5, 6, 7], line: C.Night, blush: C.Red },
  s5: { ramp: [6, 7, 8], line: C.Off, blush: C.Crimson },
  s6: { ramp: [7, 8, 9], line: C.Off, blush: C.Crimson },
} as const satisfies Record<string, SkinTone>;
export type SkinId = keyof typeof SKIN;

/**
 * Hair, fur and leaves. The browns share the skin chain, so paintOf moves
 * a brown that would melt into the skin under it (hairOn).
 */
export const HAIR_COLORS = {
  black: [10, 11, 12],
  darkbrown: [8, 9, 12],
  brown: [6, 7, 9],
  ginger: [16, 17, 7],
  blond: [15, 16, 17],
  grey: [13, 14, 10],
  white: [1, 13, 14],
  red: [17, 18, 19],
  pink: [29, 30, 19],
  blue: [23, 24, 25],
  green: [20, 31, 22],
  purple: [26, 27, 28],
} as const satisfies Record<string, Ramp>;
export type HairColorId = keyof typeof HAIR_COLORS;

/** Outfit, accent (headwear) and gear colours. */
export const COLORS = {
  yellow: [15, 16, 17],
  orange: [16, 17, 18],
  red: [17, 18, 19],
  pink: [29, 30, 19],
  purple: [26, 27, 28],
  blue: [23, 24, 25],
  mint: [20, 21, 22],
  green: [15, 31, 22],
  white: [1, 13, 14],
  charcoal: [10, 11, 12],
} as const satisfies Record<string, Ramp>;
export type ColorId = keyof typeof COLORS;

/** Iris colours (sprite code Iris). */
export const IRIS = {
  brown: C.Skin5,
  amber: C.Orange,
  green: C.Green,
  teal: C.Teal,
  blue: C.Blue,
  grey: C.Grey,
  violet: C.Violet,
} as const satisfies Record<string, ColorIndex>;
export type IrisId = keyof typeof IRIS;

/** What a Shade pixel turns the colour under it into: one step darker. */
export const DARKER: readonly ColorIndex[] = [
  0, 13, 3, 4, 5, 6, 7, 8, 9, 12, 11, 12, 12, 14, 10, 16, 17, 18, 19, 28, 21,
  22, 25, 24, 25, 28, 27, 28, 12, 30, 19, 22,
];

/** The die-cut edge of a prop's sticker: soft grey, never plain white. */
export const EDGE: ColorIndex = C.Grey;

/**
 * The pale neighbour of each palette colour: what a pet's sticker edge is
 * cut from. Tinted and softer than white, so the edge belongs to the look
 * and never reads as a glowing white line. White and grey looks get a
 * dimmer edge, not a paler one: silver would be the brightest line on
 * the screen.
 */
export const PALE: readonly ColorIndex[] = [
  14, 14, 3, 3, 3, 3, 3, 3, 3, 3, 14, 14, 14, 14, 10, 15, 15, 15, 29, 29, 20,
  20, 20, 23, 23, 23, 26, 26, 26, 29, 29, 20,
];

/** Every colour a sprite needs resolved, for one look. */
export interface Paint {
  /** One ramp per slot, in SLOTS order. */
  readonly ramps: readonly Ramp[];
  readonly line: ColorIndex;
  readonly blush: ColorIndex;
  readonly iris: ColorIndex;
  /** A patch of lighter skin, fur or leaf (sprite code Patch). */
  readonly patch: ColorIndex;
  /** The die-cut edge: a pale tone of the top, or of the fur or leaves. */
  readonly edge: ColorIndex;
}

/** The look fields paintOf reads; any Look fits. */
export interface PaintLook {
  readonly species: string;
  readonly skin: string;
  readonly hair: string;
  readonly top: string;
  readonly legs: string;
  readonly accent: string;
  readonly gear: string;
  readonly iris: string;
}

function pick<T>(table: Readonly<Record<string, T>>, id: string, or: T): T {
  return Object.hasOwn(table, id) ? (table[id] ?? or) : or;
}

const onChain = (c: ColorIndex): boolean => c >= C.Skin0 && c <= C.Skin7;

/** What brown hair becomes on the two deepest tones: a warm caramel. */
const CARAMEL: Ramp = [C.Skin2, C.Skin3, C.Skin7];

/**
 * The hair ramp as it is drawn on a skin tone. The browns share the skin
 * chain, so a brown whose fill is the skin's own fill or shade, or one
 * step from it, would melt into the head. It moves to two steps darker
 * than the skin. Past the dark end of the chain the two browns part ways,
 * so each stays a colour of its own on every tone: dark brown turns to a
 * night fill with a warm sheen, brown to a caramel lighter than the skin,
 * with a deep shade band that keeps it hair. Every other pair is left as
 * picked.
 */
export function hairOn(hair: Ramp, skin: Ramp): Ramp {
  const fill = hair[1];
  if (!onChain(fill)) return hair;
  if (Math.abs(fill - skin[1]) >= 2 && fill !== skin[2]) return hair;
  const f = Math.max(fill, skin[1] + 2);
  if (f < C.Skin7) return [f - 1, f, f + 1];
  if (fill === C.Skin7) return [C.Skin6, C.Night, C.Night];
  return CARAMEL;
}

/**
 * Fur and leaves as a head is drawn in them. A coat as dark as the ink
 * eyes would swallow the face, so the darkest ones go one step lighter.
 */
function coatOf(hair: Ramp): Ramp {
  if (hair[2] !== C.Night) return hair;
  return [hair[0] === C.Dusk ? C.Grey : hair[0] - 1, hair[0], hair[1]];
}

/**
 * A plant's leaves. No leaf is a skin tone: a head in one of the browns
 * of the skin chain, in a pot, reads as a person's. Brown turns to
 * burgundy and dark brown to wine, the nearest the palette has off the
 * chain.
 */
function leafOf(hair: Ramp): Ramp {
  if (!onChain(hair[1])) return coatOf(hair);
  return hair[1] === C.Skin7
    ? [C.Crimson, C.Plum, C.Night]
    : [C.Red, C.Crimson, C.Plum];
}

/**
 * Hair that grows on fur: the coat one step darker, so a hair style or a
 * beard on a cat still reads against its head.
 */
export function tuftOf(coat: Ramp): Ramp {
  return [coat[1], coat[2], DARKER[coat[2] & 31] ?? coat[2]];
}

/** The blush on fur or leaves: pink, or deeper where pink would not show. */
function coatBlush(coat: Ramp): ColorIndex {
  if (coat[1] === C.Pink || coat[1] === C.Red) return C.Crimson;
  if (coat[1] === C.Crimson) return C.Pink;
  return coat[1] === C.Orange ? C.Red : C.Pink;
}

/** Steps up the skin chain from a tone's fill to its vitiligo patches. */
const PATCH_STEPS = 3;

/**
 * The colours of a look. A human's skin slot is its skin tone. A cat has
 * fur and a plant leaves: the skin slot takes the hair colour, with an
 * ink line and a blush that read on any of those. The tone slot is the
 * picked skin tone on every species: a cat's muzzle, belly and paws are
 * drawn in it, and the clay of a plant's pot. A cat's hair slot is
 * its coat a step darker (tuftOf); a plant's is its leaves again, which
 * are drawn in it. An unknown id falls back to the first entry of its
 * table.
 */
export function paintOf(look: PaintLook): Paint {
  const picked = pick<Ramp>(HAIR_COLORS, look.hair, HAIR_COLORS.black);
  const tone = pick<SkinTone>(SKIN, look.skin, SKIN.s1);
  const human = look.species === "human";
  const coat = look.species === "plant" ? leafOf(picked) : coatOf(picked);
  const skin = human ? tone.ramp : coat;
  const hair = human
    ? hairOn(picked, tone.ramp)
    : look.species === "plant"
      ? coat
      : tuftOf(coat);
  const top = pick<Ramp>(COLORS, look.top, COLORS.yellow);
  return {
    ramps: [
      skin,
      hair,
      top,
      pick<Ramp>(COLORS, look.legs, COLORS.yellow),
      pick<Ramp>(COLORS, look.accent, COLORS.yellow),
      pick<Ramp>(COLORS, look.gear, COLORS.yellow),
      tone.ramp,
    ],
    line: human ? tone.line : C.Off,
    blush: human ? tone.blush : coatBlush(coat),
    iris: pick<ColorIndex>(IRIS, look.iris, IRIS.brown),
    patch: human ? Math.max(C.Skin0, skin[1] - PATCH_STEPS) : skin[0],
    edge: PALE[(human ? top : coat)[1] & 31] ?? EDGE,
  };
}

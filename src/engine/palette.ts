// The fixed 16 colour palette, as it would sit in flash: saturated hues that
// stay readable on an unlit (black) OLED. Index 0 is "pixel off".

import type { ColorIndex } from "./types.ts";

export type Rgb = readonly [number, number, number];

export const PALETTE: readonly [
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
  Rgb,
] = [
  [0, 0, 0], // 0 off
  [244, 244, 236], // 1 paper white
  [150, 160, 184], // 2 grey
  [58, 66, 92], // 3 slate
  [255, 59, 78], // 4 red
  [255, 138, 31], // 5 orange
  [255, 210, 63], // 6 yellow
  [61, 220, 132], // 7 green
  [46, 230, 197], // 8 mint
  [63, 169, 255], // 9 sky
  [91, 91, 255], // 10 indigo
  [177, 92, 255], // 11 violet
  [255, 111, 181], // 12 pink
  [255, 211, 168], // 13 light skin
  [201, 138, 90], // 14 tan skin
  [146, 88, 56], // 15 brown
];

export const C = {
  Off: 0,
  White: 1,
  Grey: 2,
  Slate: 3,
  Red: 4,
  Orange: 5,
  Yellow: 6,
  Green: 7,
  Mint: 8,
  Sky: 9,
  Indigo: 10,
  Violet: 11,
  Pink: 12,
  SkinLight: 13,
  SkinTan: 14,
  Brown: 15,
} as const satisfies Record<string, ColorIndex>;

export function rgbOf(index: number): Rgb {
  return PALETTE[index & 15] ?? PALETTE[0];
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

// Small portraits of a pet, chest up, for the starter tiles. Every pet
// pixel is a whole number of device pixels, so the art stays as crisp as
// it is on the device at any pixel ratio, and the crop grows or shrinks by
// whole pet pixels until the picture fills its tile.

import { petImage } from "../engine/draw/pet.ts";
import type { Look } from "../engine/looks.ts";
import { hexOf } from "../engine/palette.ts";
import { HEAD_H } from "../engine/parts/heads.ts";
import { PX } from "../engine/types.ts";

/** Pet pixels of hair or hat kept above the top of the head, at most. */
const HEADROOM = 16;
/** The tightest crop: the head with its ears and a little hair. */
const TIGHT_SIDE = 44;
/** The widest: all the headroom, the head and this much chest. */
const CHEST = 10;
const WIDE_SIDE = HEADROOM + HEAD_H + CHEST;

export interface PortraitCrop {
  /** Pet pixels a side of the square crop. */
  side: number;
  /** Device pixels a side of one pet pixel. */
  zoom: number;
  /** Rows kept above the top of the head. */
  headroom: number;
}

/**
 * The crop for a tile `room` device pixels wide: the biggest whole zoom at
 * which the tight crop still fits, then as many more pet pixels as fit
 * beside it.
 */
export function portraitCrop(room: number): PortraitCrop {
  const zoom = Math.max(1, Math.floor(room / TIGHT_SIDE));
  const side = Math.max(8, Math.min(WIDE_SIDE, Math.floor(room / zoom)));
  // More of the crop goes to hair than to chest as it grows.
  const headroom = Math.max(
    0,
    Math.min(HEADROOM, Math.round((side - HEAD_H) * 0.6)),
  );
  return { side, zoom, headroom };
}

/**
 * Draws one portrait per canvas, all with the same crop. `room` is the CSS
 * width a canvas may take.
 */
export function drawPortraits(
  targets: readonly { canvas: HTMLCanvasElement; look: Look }[],
  room: number,
): void {
  const dpr = window.devicePixelRatio || 1;
  const { side, zoom, headroom } = portraitCrop(Math.floor(room * dpr));
  for (const { canvas, look } of targets) {
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const pet = petImage(look, "happy", "stand");
    const { img } = pet;
    canvas.width = side * zoom;
    canvas.height = side * zoom;
    canvas.style.width = `${(side * zoom) / dpr}px`;
    canvas.style.height = `${(side * zoom) / dpr}px`;
    const x0 = pet.axis - Math.floor(side / 2);
    const y0 = pet.top - headroom;
    for (let y = 0; y < side; y++) {
      const sy = y0 + y;
      if (sy < 0 || sy >= img.h) continue;
      for (let x = 0; x < side; x++) {
        const sx = x0 + x;
        if (sx < 0 || sx >= img.w) continue;
        const c = img.data[sy * img.w + sx] ?? PX.Clear;
        if (c === PX.Clear) continue;
        ctx.fillStyle = hexOf(c);
        ctx.fillRect(x * zoom, y * zoom, zoom, zoom);
      }
    }
  }
}

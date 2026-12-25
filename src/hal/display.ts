// The display driver of the simulator: paints the engine's 48 x 48
// framebuffer as an LED matrix. Each logical pixel is a 10 px cell holding
// an 8 x 8 rounded lit square, so 2 px of unlit panel separate neighbours.
// A second, tiny canvas gets the same frame at 48 x 48; CSS scales and
// blurs it into the bloom around lit pixels.

import { hexOf, rgbOf } from "../engine/palette.ts";
import { SCREEN } from "../engine/types.ts";

const CELL = 10;
const LIT = 8;
const RADIUS = 2;

export interface Display {
  present(fb: Uint8Array, flip: boolean): void;
}

/** One lit pixel per palette colour, drawn once and stamped per frame. */
function makeTiles(scale: number): HTMLCanvasElement[] {
  const tiles: HTMLCanvasElement[] = [];
  const size = CELL * scale;
  const inset = ((CELL - LIT) / 2) * scale;
  for (let c = 0; c < 16; c++) {
    const tile = document.createElement("canvas");
    tile.width = size;
    tile.height = size;
    const ctx = tile.getContext("2d");
    if (ctx) {
      ctx.fillStyle = hexOf(c);
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(inset, inset, LIT * scale, LIT * scale, RADIUS * scale);
      } else {
        ctx.rect(inset, inset, LIT * scale, LIT * scale);
      }
      ctx.fill();
    }
    tiles.push(tile);
  }
  return tiles;
}

export function createDisplay(
  canvas: HTMLCanvasElement,
  glow: HTMLCanvasElement,
): Display {
  // Twice the 480 px panel is plenty; more only costs fill rate.
  const scale = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
  const cell = CELL * scale;
  canvas.width = SCREEN * cell;
  canvas.height = SCREEN * cell;
  glow.width = SCREEN;
  glow.height = SCREEN;
  const ctx = canvas.getContext("2d");
  const glowCtx = glow.getContext("2d");
  const tiles = makeTiles(scale);
  const image = glowCtx ? glowCtx.createImageData(SCREEN, SCREEN) : null;
  const last = new Uint8Array(SCREEN * SCREEN);
  let lastFlip = false;
  let drawn = false;

  function same(fb: Uint8Array, flip: boolean): boolean {
    if (!drawn || flip !== lastFlip) return false;
    for (let i = 0; i < last.length; i++) {
      if (fb[i] !== last[i]) return false;
    }
    return true;
  }

  function present(fb: Uint8Array, flip: boolean): void {
    // Most ticks change nothing; 2304 drawImage calls are worth skipping.
    if (same(fb, flip)) return;
    last.set(fb.subarray(0, last.length));
    lastFlip = flip;
    drawn = true;
    const n = SCREEN * SCREEN;
    // Unlit pixels stay see-through: the element behind is the black panel,
    // and the bloom layer may sit under or over this one.
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < n; i++) {
      const c = (fb[flip ? n - 1 - i : i] ?? 0) & 15;
      if (image) {
        const [r, g, b] = rgbOf(c);
        image.data[i * 4] = r;
        image.data[i * 4 + 1] = g;
        image.data[i * 4 + 2] = b;
        image.data[i * 4 + 3] = c === 0 ? 0 : 255;
      }
      if (c === 0 || !ctx) continue;
      const tile = tiles[c];
      if (tile) {
        ctx.drawImage(tile, (i % SCREEN) * cell, Math.floor(i / SCREEN) * cell);
      }
    }
    if (image && glowCtx) glowCtx.putImageData(image, 0, 0);
  }

  return { present };
}

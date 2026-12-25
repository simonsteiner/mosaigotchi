// The picture a shared link shows: the device on the mat with the first
// starter pet on its screen, and the name beside it. Drawn at build time
// by src/pages/og.png.ts from the engine's own frame, so the card can
// never show art the simulator does not. Node only (zlib): the page's
// scripts never import this.

import { crc32, deflateSync } from "node:zlib";

import { createView, render } from "../engine/draw/scene.ts";
import { createFb } from "../engine/fb.ts";
import { BIG_W, bigRows } from "../engine/font.ts";
import { EXAMPLES } from "../engine/looks.ts";
import { createModel } from "../engine/model.ts";
import { rgbOf, type Rgb } from "../engine/palette.ts";
import { adopt, enter, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import { PetState, SCREEN } from "../engine/types.ts";

export const OG_W = 1200;
export const OG_H = 630;

// The bench's colours, as in styles/global.css.
const MAT: Rgb = [42, 86, 155];
const MAT_LAMP: Rgb = [53, 102, 176];
const MAT_DEEP: Rgb = [28, 60, 114];
const MAT_LINE: Rgb = [63, 111, 184];
const BENCH: Rgb = [11, 18, 34];
const SHELL: Rgb = [21, 23, 29];
const PAPER: Rgb = [238, 243, 251];
const PAPER_DIM: Rgb = [200, 214, 238];
const BLACK: Rgb = [0, 0, 0];

/** One screen pixel on the card: a 5 px dot and a 1 px gap, as on the page. */
const CELL = 6;
const DEVICE = { x: 60, y: 20, side: 560, radius: 56 };
const BEZEL = (DEVICE.side - SCREEN * CELL) / 2;
/** Where the mat ends and the bench top shows. */
const MAT_END = 604;
const GRID = 40;

interface Canvas {
  readonly w: number;
  readonly h: number;
  /** Three bytes a pixel. */
  readonly data: Uint8Array;
}

function mix(c: Canvas, x: number, y: number, rgb: Rgb, alpha: number): void {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h || alpha <= 0) return;
  const i = (y * c.w + x) * 3;
  const a = Math.min(1, alpha);
  for (let k = 0; k < 3; k++) {
    c.data[i + k] = Math.round((c.data[i + k] ?? 0) * (1 - a) + rgb[k]! * a);
  }
}

function fill(
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  rgb: Rgb,
  alpha = 1,
): void {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) mix(c, px, py, rgb, alpha);
  }
}

/** A filled box with round corners and soft edges. */
function roundBox(
  c: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  rgb: Rgb,
  alpha = 1,
): void {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      // How far the pixel's middle is outside the box of corner centres.
      const dx = Math.max(
        x + radius - px - 0.5,
        px + 0.5 - (x + w - radius),
        0,
      );
      const dy = Math.max(
        y + radius - py - 0.5,
        py + 0.5 - (y + h - radius),
        0,
      );
      const cover = radius + 0.5 - Math.hypot(dx, dy);
      mix(c, px, py, rgb, Math.max(0, Math.min(1, cover)) * alpha);
    }
  }
}

/** A line of the 5 x 7 font as lit dots, `cell` pixels a dot and its gap. */
function dots(
  c: Canvas,
  text: string,
  x: number,
  y: number,
  cell: number,
  rgb: Rgb,
): void {
  [...text].forEach((ch, index) => {
    bigRows(ch).forEach((bits, row) => {
      for (let col = 0; col < BIG_W; col++) {
        if (!(bits & (1 << (BIG_W - 1 - col)))) continue;
        const px = x + (index * (BIG_W + 1) + col) * cell;
        fill(c, px, y + row * cell, cell - 1, cell - 1, rgb);
      }
    });
  });
}

/** The first starter pet at home, a moment into its idle scene. */
function idleFrame(): Uint8Array {
  const first = EXAMPLES[0];
  const m = createModel(7);
  enter(m, PetState.Adopt, []);
  if (first) adopt(m, first.name, first.look, []);
  enter(m, PetState.Idle, []);
  const fb = createFb();
  const view = createView();
  const still = { mic: 0, shaking: false, timeScale: 1 };
  for (let i = 0; i < 12; i++) {
    step(m, TICK_MS, [], still, []);
    render(fb, m, view, TICK_MS);
  }
  return fb;
}

/** The card as RGB bytes, OG_W by OG_H. */
export function drawOgImage(): Uint8Array {
  const c: Canvas = {
    w: OG_W,
    h: OG_H,
    data: new Uint8Array(OG_W * OG_H * 3),
  };
  fill(c, 0, 0, OG_W, OG_H, MAT);
  // Lamp light pooling under the device.
  const cx = DEVICE.x + DEVICE.side / 2;
  const cy = DEVICE.y + DEVICE.side / 2;
  for (let y = 0; y < MAT_END; y++) {
    for (let x = 0; x < OG_W; x++) {
      const d = Math.hypot((x - cx) / 620, (y - cy) / 430);
      mix(c, x, y, MAT_LAMP, 1 - d);
    }
  }
  // The grid printed on the mat.
  for (let x = GRID; x < OG_W; x += GRID)
    fill(c, x, 0, 1, MAT_END, PAPER, 0.06);
  for (let y = GRID; y < MAT_END; y += GRID)
    fill(c, 0, y, OG_W, 1, PAPER, 0.06);
  // The mat's front edge, and the bench top in front of it.
  fill(c, 0, MAT_END, OG_W, 1, MAT_LINE);
  fill(c, 0, MAT_END + 1, OG_W, 5, MAT_DEEP);
  fill(c, 0, MAT_END + 6, OG_W, OG_H - MAT_END - 6, BENCH);

  // The device: its shadow on the mat, the shell, the screen.
  const d = DEVICE;
  for (let i = 0; i < 14; i++) {
    roundBox(
      c,
      d.x + 10 - i,
      d.y + 22 - i,
      d.side - 20 + 2 * i,
      d.side - 20 + 2 * i,
      d.radius,
      [6, 16, 40],
      0.035,
    );
  }
  roundBox(c, d.x, d.y, d.side, d.side, d.radius, SHELL);
  const sx = d.x + BEZEL;
  const sy = d.y + BEZEL;
  roundBox(
    c,
    sx - 2,
    sy - 2,
    SCREEN * CELL + 4,
    SCREEN * CELL + 4,
    18,
    [11, 13, 18],
  );
  roundBox(c, sx, sy, SCREEN * CELL, SCREEN * CELL, 16, BLACK);
  const fb = idleFrame();
  for (let i = 0; i < SCREEN * SCREEN; i++) {
    const index = fb[i] ?? 0;
    if (index === 0) continue;
    const col = i % SCREEN;
    const row = (i - col) / SCREEN;
    fill(c, sx + col * CELL, sy + row * CELL, CELL - 1, CELL - 1, rgbOf(index));
  }

  // The name in the device's own font, and the page's tagline under it.
  dots(c, "MOSAIGOTCHI", 678, 212, 7, PAPER);
  dots(c, "A CLINGY", 678, 296, 4, PAPER_DIM);
  dots(c, "POCKET PARTNER", 678, 338, 4, PAPER_DIM);
  return c.data;
}

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + body.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
  return out;
}

/** RGB bytes as a PNG file: 8 bits a channel, no filter, one IDAT. */
export function encodePng(rgb: Uint8Array, w: number, h: number): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, w);
  view.setUint32(4, h);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB
  const row = w * 3 + 1;
  const raw = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * row + 1);
  }
  const parts = [
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export function ogPng(): Uint8Array {
  return encodePng(drawOgImage(), OG_W, OG_H);
}

// The display driver of the simulator: paints the engine's 80 x 80
// framebuffer as a dot matrix. At full size each logical pixel is a 6 px
// cell holding a 5 x 5 rounded lit dot, so 1 px of unlit panel separates
// neighbours and the screen is 480 px a side, as on the device. The canvas
// always has one backing pixel per device pixel, whatever the pixel ratio
// and however small the page makes the device, and snapDevice() sizes the
// device so a cell is a whole number of them: no dot is ever resampled.
// A second, tiny canvas gets the same frame at 80 x 80; CSS scales and
// blurs it into the bloom around lit pixels.

import { hexOf, rgbOf } from "../engine/palette.ts";
import { SCREEN } from "../engine/types.ts";

const COLOURS = 32;
/** CSS pixels of one cell on the full size device. */
const CELL = 6;
/** More backing pixels than this a side only cost fill rate. */
const MAX_SIDE = 1920;

export interface Display {
  present(fb: Uint8Array, flip: boolean): void;
  dispose(): void;
}

/** The unlit gap beside a dot, for a cell of `cell` device pixels. */
export function gapOf(cell: number): number {
  return cell < 3 ? 0 : Math.max(1, Math.round(cell / CELL));
}

/**
 * Where the 80 cells start along one axis of a canvas `side` device pixels
 * long: 81 whole numbers, so every dot has hard edges even when the side
 * is no multiple of 80 (dots then differ by one pixel).
 */
export function cellEdges(side: number): Int32Array {
  const edges = new Int32Array(SCREEN + 1);
  for (let i = 0; i <= SCREEN; i++) {
    edges[i] = Math.round((i * side) / SCREEN);
  }
  return edges;
}

function devicePixels(canvas: HTMLCanvasElement, entry?: ResizeObserverEntry) {
  const dpr = window.devicePixelRatio || 1;
  const guess = Math.round(canvas.getBoundingClientRect().width * dpr);
  // The observer's count is exact where CSS pixels times the ratio is a
  // pixel off. Further off than that it counts something else (a device
  // emulator's real screen), and the guess is the better number.
  const exact = entry?.devicePixelContentBoxSize?.[0]?.inlineSize;
  const side = exact && Math.abs(exact - guess) <= 1 ? exact : guess;
  // Nothing laid out yet (a hidden tab, a test page): the full size panel.
  if (!side) return SCREEN * CELL;
  return Math.round(side / Math.ceil(side / MAX_SIDE));
}

export function createDisplay(
  canvas: HTMLCanvasElement,
  glow: HTMLCanvasElement,
): Display {
  glow.width = SCREEN;
  glow.height = SCREEN;
  const ctx = canvas.getContext("2d");
  const glowCtx = glow.getContext("2d");
  const image = glowCtx ? glowCtx.createImageData(SCREEN, SCREEN) : null;
  const last = new Uint8Array(SCREEN * SCREEN);
  /** One lit dot per colour and dot size, drawn once and stamped. */
  const tiles = new Map<number, HTMLCanvasElement>();
  let edges = cellEdges(SCREEN * CELL);
  let gap = 1;
  let lastFlip = false;
  let drawn = false;

  function tile(c: number, w: number, h: number): HTMLCanvasElement {
    const key = (c << 16) | (w << 8) | h;
    let t = tiles.get(key);
    if (t) return t;
    t = document.createElement("canvas");
    t.width = w;
    t.height = h;
    const tctx = t.getContext("2d");
    if (tctx) {
      tctx.fillStyle = hexOf(c);
      tctx.beginPath();
      const radius = Math.min(w, h) / 5;
      if (typeof tctx.roundRect === "function" && radius >= 1) {
        tctx.roundRect(0, 0, w, h, radius);
      } else {
        tctx.rect(0, 0, w, h);
      }
      tctx.fill();
    }
    tiles.set(key, t);
    return t;
  }

  function resize(side: number): void {
    if (canvas.width === side && canvas.height === side) return;
    canvas.width = side;
    canvas.height = side;
    edges = cellEdges(side);
    gap = gapOf(side / SCREEN);
    tiles.clear();
    if (drawn) paint(last, false);
  }

  /** Draws `fb` as it is; present() has already turned a flipped frame. */
  function paint(fb: Uint8Array, flip: boolean): void {
    const n = SCREEN * SCREEN;
    // Unlit pixels stay see-through: the element behind is the black panel,
    // and the bloom layer may sit under or over this one.
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < n; i++) {
      const c = (fb[flip ? n - 1 - i : i] ?? 0) & (COLOURS - 1);
      last[i] = c;
      if (image) {
        const [r, g, b] = rgbOf(c);
        image.data[i * 4] = r;
        image.data[i * 4 + 1] = g;
        image.data[i * 4 + 2] = b;
        image.data[i * 4 + 3] = c === 0 ? 0 : 255;
      }
      if (c === 0 || !ctx) continue;
      const col = i % SCREEN;
      const row = (i - col) / SCREEN;
      const x = edges[col] ?? 0;
      const y = edges[row] ?? 0;
      const w = (edges[col + 1] ?? x) - x - gap;
      const h = (edges[row + 1] ?? y) - y - gap;
      if (w > 0 && h > 0) ctx.drawImage(tile(c, w, h), x, y);
    }
    if (image && glowCtx) glowCtx.putImageData(image, 0, 0);
  }

  /** `last` holds the frame as it was painted, the flip already applied. */
  function same(fb: Uint8Array, flip: boolean): boolean {
    if (!drawn || flip !== lastFlip) return false;
    const n = last.length;
    for (let i = 0; i < n; i++) {
      if (((fb[flip ? n - 1 - i : i] ?? 0) & (COLOURS - 1)) !== last[i]) {
        return false;
      }
    }
    return true;
  }

  function present(fb: Uint8Array, flip: boolean): void {
    // Most ticks change nothing; 6400 drawImage calls are worth skipping.
    if (same(fb, flip)) return;
    lastFlip = flip;
    drawn = true;
    paint(fb, flip);
  }

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      resize(devicePixels(canvas, entry));
    });
    try {
      observer.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      // A browser without that box reports CSS pixels; devicePixels()
      // multiplies them out.
      observer.observe(canvas);
    }
  }
  // A change of pixel ratio alone (page zoom, another monitor) resizes
  // nothing in CSS pixels, and not every browser tells the observer.
  const remeasure = () => resize(devicePixels(canvas));
  window.addEventListener("resize", remeasure);
  remeasure();

  return {
    present,
    dispose() {
      observer?.disconnect();
      window.removeEventListener("resize", remeasure);
    },
  };
}

/**
 * The share of the device's width its screen takes. The bezel around the
 * screen is `bezelCqw` hundredths of the device's width on each side
 * (--bezel in device.css).
 */
export function screenShare(bezelCqw: number): number {
  return 1 - (2 * bezelCqw) / 100;
}

/**
 * The device width, in CSS pixels, nearest to `wish` at which a cell of the
 * screen is a whole number of device pixels, and no wider than `room`.
 * Null when a cell would be under two device pixels: the page's own size
 * is then as good as any.
 */
export function snapWidth(
  wish: number,
  room: number,
  share: number,
  dpr: number,
): number | null {
  if (!(wish > 0 && share > 0 && share <= 1 && dpr > 0)) return null;
  const widthOf = (cell: number) => (cell * SCREEN) / dpr / share;
  let cell = Math.round((wish * share * dpr) / SCREEN);
  if (widthOf(cell) > room) cell--;
  return cell < 2 ? null : widthOf(cell);
}

/**
 * How wide the device may get: the inside of the nearest box around the
 * slot. A parent that CSS has dissolved (display: contents) has no box and
 * measures 0, which is no room at all, so the next one out is asked.
 */
function roomFor(slot: HTMLElement, wish: number): number {
  for (let box = slot.parentElement; box; box = box.parentElement) {
    if (box.clientWidth <= 0) continue;
    const style = getComputedStyle(box);
    const pad =
      (parseFloat(style.paddingLeft) || 0) +
      (parseFloat(style.paddingRight) || 0);
    return box.clientWidth - pad;
  }
  return wish;
}

/**
 * Sizes the device so its screen is 80 cells of a whole number of device
 * pixels. `slot` is the box CSS gives the device (its width is the wish);
 * `device` gets its real width in --device-w, a little under or over the
 * wish but never wider than the box around the slot. How much of the device the
 * bezel takes is CSS's business: the device says so in --bezel, and
 * nothing is measured back off the result, so a second run with nothing
 * changed writes nothing. Returns the function that stops it.
 */
export function snapDevice(slot: HTMLElement, device: HTMLElement): () => void {
  /** What --device-w holds: "" while the page's own size stands. */
  let set = "";
  let queued = 0;

  function fit(): void {
    queued = 0;
    const wish = slot.getBoundingClientRect().width;
    if (!(wish > 0)) return;
    const room = roomFor(slot, wish);
    const bezel = parseFloat(
      getComputedStyle(device).getPropertyValue("--bezel"),
    );
    const share = screenShare(Number.isFinite(bezel) ? bezel : 0);
    const width = snapWidth(wish, room, share, window.devicePixelRatio || 1);
    // Three decimals are finer than any layout unit, and the same number
    // always gives the same text.
    const next = width === null ? "" : `${width.toFixed(3)}px`;
    if (next === set) return;
    set = next;
    if (next) device.style.setProperty("--device-w", next);
    else device.style.removeProperty("--device-w");
  }

  // A new width changes the slot's height, which the observer reports in
  // turn: writing from inside its callback would resize what it observes
  // in the same frame. The next frame does it, once for a burst.
  function later(): void {
    if (!queued) queued = requestAnimationFrame(fit);
  }

  const observer =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(later)
      : undefined;
  observer?.observe(slot);
  // Zooming the page changes the pixel ratio without resizing the slot.
  window.addEventListener("resize", later);
  fit();
  return () => {
    observer?.disconnect();
    window.removeEventListener("resize", later);
    if (queued) cancelAnimationFrame(queued);
  };
}

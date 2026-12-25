// The dot matrix geometry: cells of whole device pixels, a 5 px lit dot in
// a 6 px cell at full size, and the same proportion at every pixel ratio.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCREEN } from "../engine/types.ts";
import {
  cellEdges,
  gapOf,
  screenShare,
  snapDevice,
  snapWidth,
} from "./display.ts";

test("at full size a cell is 6 px: a 5 px dot and a 1 px gap", () => {
  const edges = cellEdges(480);
  assert.equal(edges.length, SCREEN + 1);
  assert.equal(edges[0], 0);
  assert.equal(edges[SCREEN], 480);
  for (let i = 0; i < SCREEN; i++) assert.equal(edges[i + 1]! - edges[i]!, 6);
  assert.equal(gapOf(6), 1);
});

test("pixel ratios 2 and 3 keep the proportion", () => {
  assert.equal(gapOf(12), 2);
  assert.equal(gapOf(18), 3);
  for (let i = 0; i < SCREEN; i++) {
    assert.equal(cellEdges(960)[i + 1]! - cellEdges(960)[i]!, 12);
    assert.equal(cellEdges(1440)[i + 1]! - cellEdges(1440)[i]!, 18);
  }
});

test("a small device still shows a gap, a tiny one drops it", () => {
  assert.equal(gapOf(5), 1);
  assert.equal(gapOf(3), 1);
  assert.equal(gapOf(2), 0);
  assert.equal(gapOf(1), 0);
});

test("a side that is no multiple of 80 still gives whole, even cells", () => {
  for (const side of [81, 250, 333, 479, 481, 719, 1000]) {
    const edges = cellEdges(side);
    assert.equal(edges[0], 0);
    assert.equal(edges[SCREEN], side);
    const low = Math.floor(side / SCREEN);
    for (let i = 0; i < SCREEN; i++) {
      const w = edges[i + 1]! - edges[i]!;
      assert.ok(Number.isInteger(w));
      assert.ok(w === low || w === low + 1, `${side}: cell ${i} is ${w}`);
    }
  }
});

// ---- The device takes a width at which a cell is whole device pixels ----

const SHARE = screenShare(7.14);

test("the snapped device gives the screen whole device pixels a cell", () => {
  for (const dpr of [1, 1.25, 1.5, 2, 3]) {
    for (let wish = 180; wish <= 560; wish += 20) {
      const width = snapWidth(wish, 2000, SHARE, dpr);
      assert.ok(width !== null, `${wish} px at ${dpr}`);
      const cell = (width * SHARE * dpr) / SCREEN;
      assert.ok(Math.abs(cell - Math.round(cell)) < 1e-9, `${wish} at ${dpr}`);
      // Half a cell either way, at most.
      const half = (0.5 * SCREEN) / dpr / SHARE;
      assert.ok(Math.abs(width - wish) <= half + 1e-9, `${wish} at ${dpr}`);
    }
  }
});

test("the snapped device is never wider than the room it has", () => {
  for (const wish of [280, 358, 500, 520, 560]) {
    const width = snapWidth(wish, wish, SHARE, 2);
    assert.ok(width !== null && width <= wish, `${wish} px`);
  }
});

test("a device too small for two device pixels a cell is left alone", () => {
  assert.equal(snapWidth(100, 100, SHARE, 1), null);
  assert.equal(snapWidth(0, 100, SHARE, 2), null);
});

/**
 * A stand-in page around snapDevice(): a slot of `slotW` CSS pixels whose
 * observer fires whenever the device's width is written, as the browser's
 * does. Returns the widths written to --device-w and a way to play the
 * next frames.
 */
function fakePage(
  slotW: number,
  dpr: number,
  parent: object = { clientWidth: 900 },
) {
  const writes: string[] = [];
  let frames: (() => void)[] = [];
  let observed: (() => void) | undefined;
  const g = globalThis as Record<string, unknown>;
  const saved = {
    window: g.window,
    getComputedStyle: g.getComputedStyle,
    ResizeObserver: g.ResizeObserver,
    requestAnimationFrame: g.requestAnimationFrame,
    cancelAnimationFrame: g.cancelAnimationFrame,
  };
  g.window = {
    devicePixelRatio: dpr,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  g.getComputedStyle = (el: { pad?: string }) => ({
    getPropertyValue: (name: string) => (name === "--bezel" ? " 7.14" : ""),
    paddingLeft: el.pad ?? "0px",
    paddingRight: el.pad ?? "0px",
  });
  g.ResizeObserver = class {
    constructor(fn: () => void) {
      observed = fn;
    }
    observe() {}
    disconnect() {}
  };
  g.requestAnimationFrame = (fn: () => void) => frames.push(fn);
  g.cancelAnimationFrame = () => {};
  const slot = {
    getBoundingClientRect: () => ({ width: slotW }),
    parentElement: parent,
  } as unknown as HTMLElement;
  const device = {
    style: {
      setProperty: (_: string, value: string) => {
        writes.push(value);
        // The device's new width changes the slot's height: the observer
        // reports it, as the browser does.
        observed?.();
      },
      removeProperty: () => writes.push(""),
    },
  } as unknown as HTMLElement;
  const stop = snapDevice(slot, device);
  return {
    writes,
    /** Plays queued frames, and reports a resize before each. */
    run(n: number): void {
      for (let i = 0; i < n; i++) {
        observed?.();
        const now = frames;
        frames = [];
        for (const fn of now) fn();
      }
    },
    restore(): void {
      stop();
      Object.assign(g, saved);
    },
  };
}

test("sizing the device settles: a second run writes nothing", () => {
  // 500 and 520 px at pixel ratio 2 are the slots that never settled while
  // the screen's share was measured back off the page.
  for (const dpr of [1, 2, 3]) {
    for (const slotW of [280, 358, 440, 480, 500, 520, 540, 560]) {
      const page = fakePage(slotW, dpr);
      try {
        page.run(50);
        assert.equal(page.writes.length, 1, `${slotW} px at ${dpr}`);
        assert.match(page.writes[0] ?? "", /^\d+\.\d{3}px$/);
      } finally {
        page.restore();
      }
    }
  }
});

test("a parent without a box does not count as no room", () => {
  // Stacked under the lab the stage is display: contents and measures 0;
  // the bench around it is the room, less its padding.
  const widthIn = (parent: object): number => {
    const page = fakePage(287, 2, parent);
    try {
      return parseFloat(page.writes[0] ?? "");
    } finally {
      page.restore();
    }
  };
  const bench = { clientWidth: 390, pad: "16px" };
  const dissolved = { clientWidth: 0, parentElement: bench };
  const wide = snapWidth(287, 358, SHARE, 2);
  assert.ok(wide !== null);
  assert.equal(widthIn(dissolved), Number(wide.toFixed(3)));
  assert.equal(widthIn(bench), widthIn(dissolved));
  // A bench with less room than the device wishes takes a cell off.
  const tight = { clientWidth: 0, parentElement: { clientWidth: 270 } };
  assert.ok(widthIn(tight) <= 270);
});

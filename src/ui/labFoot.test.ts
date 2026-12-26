// The lab's dead line lies over the panel's last rows; only a control in
// use is scrolled clear of it, and only as far as it takes.

import assert from "node:assert/strict";
import { test } from "node:test";

import { CLEAR_GAP, scrollToClear } from "./labFoot.ts";

// A panel from y 16 to 256 with a line of 60 px at its foot.
const PANEL_TOP = 16;
const LINE_TOP = 196;

test("a control above the line stays where it is", () => {
  assert.equal(
    scrollToClear({ top: 100, bottom: 136 }, LINE_TOP, PANEL_TOP),
    0,
  );
  assert.equal(
    scrollToClear({ top: 160, bottom: 196 }, LINE_TOP, PANEL_TOP),
    0,
  );
});

test("a control under the line moves by what is under it and a gap", () => {
  // Wholly under: a slider of 36 px at the panel's very foot.
  assert.equal(
    scrollToClear({ top: 220, bottom: 256 }, LINE_TOP, PANEL_TOP),
    60 + CLEAR_GAP,
  );
  // Partly under, by a fraction of a pixel: the whole pixel is scrolled.
  assert.equal(
    scrollToClear({ top: 160.5, bottom: 196.5 }, LINE_TOP, PANEL_TOP),
    1 + CLEAR_GAP,
  );
});

test("a control too tall for the room keeps its top in the panel", () => {
  // 200 px tall in a panel with 180 px above the line.
  assert.equal(
    scrollToClear({ top: 40, bottom: 240 }, LINE_TOP, PANEL_TOP),
    24,
  );
  assert.equal(scrollToClear({ top: 10, bottom: 240 }, LINE_TOP, PANEL_TOP), 0);
});

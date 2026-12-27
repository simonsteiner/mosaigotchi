// The sound has to come out the same however it is cut into blocks.

import assert from "node:assert/strict";
import { test } from "node:test";

import { createResampler } from "./resample.ts";

/** A quarter of a second of a 220 Hz tone at 24 kHz. */
const TONE = Int16Array.from({ length: 6000 }, (_, i) =>
  Math.round(8000 * Math.sin((2 * Math.PI * 220 * i) / 24000)),
);

function render(step: number, cuts: readonly number[]): number[] {
  const r = createResampler(step, 1);
  const out: number[] = [];
  let at = 0;
  for (const cut of [...cuts, TONE.length]) {
    out.push(...r.push(TONE.slice(at, cut)));
    at = cut;
  }
  return out;
}

test("a line cut into blocks sounds like the line in one piece", () => {
  for (const step of [0.5, 24000 / 44100, 0.66]) {
    const whole = render(step, []);
    // Blocks of any size, down to one sample and none at all.
    const cut = render(step, [1, 2, 3, 3, 240, 1000, 5999]);
    assert.equal(cut.length, whole.length);
    const off = cut.map((v, i) => Math.abs(v - (whole[i] ?? 0)));
    assert.ok(Math.max(...off) < 1e-6, `${Math.max(...off)}`);
  }
});

test("a smaller step makes more samples of the same sound", () => {
  const step = 24000 / 48000;
  const out = render(step, []);
  assert.ok(Math.abs(out.length - TONE.length / step) < 8);
  // The curve goes through the sound: no sample is far from the sine.
  for (let i = 100; i < out.length - 100; i++) {
    // It starts two samples early, on the silence before the line.
    const t = (i * step - 2) / 24000;
    const want = Math.tanh((8000 / 32768) * Math.sin(2 * Math.PI * 220 * t));
    assert.ok(Math.abs((out[i] ?? 0) - want) < 0.002, `sample ${i}`);
  }
});

test("a loud sound stays inside what a speaker takes", () => {
  const r = createResampler(0.5, 4);
  const out = r.push(Int16Array.from(TONE, (v) => v * 4));
  assert.ok(out.every((v) => Math.abs(v) <= 1));
});

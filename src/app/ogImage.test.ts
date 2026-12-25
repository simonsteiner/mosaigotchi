// The link preview picture: a PNG any decoder takes, with the device, the
// pet on its screen and the mat around it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, inflateSync } from "node:zlib";

import { OG_H, OG_W, drawOgImage, encodePng, ogPng } from "./ogImage.ts";

/** The chunks of a PNG file, each with its CRC checked. */
function chunksOf(png: Uint8Array): { type: string; body: Uint8Array }[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const out = [];
  let at = 8;
  while (at < png.length) {
    const n = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + n);
    assert.equal(
      view.getUint32(at + 8 + n),
      crc32(png.subarray(at + 4, at + 8 + n)),
      `CRC of ${type}`,
    );
    out.push({ type, body });
    at += 12 + n;
  }
  return out;
}

test("a PNG round trips through a decoder's steps", () => {
  const rgb = Uint8Array.of(255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 8, 7);
  const png = encodePng(rgb, 2, 2);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks = chunksOf(png);
  assert.deepEqual(
    chunks.map((c) => c.type),
    ["IHDR", "IDAT", "IEND"],
  );
  const head = chunks[0]!.body;
  // 2 x 2, 8 bits a channel, RGB, no interlace.
  assert.deepEqual([...head], [0, 0, 0, 2, 0, 0, 0, 2, 8, 2, 0, 0, 0]);
  const raw = inflateSync(chunks[1]!.body);
  // Each row: filter 0, then its pixels.
  assert.deepEqual([...raw], [0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 255, 9, 8, 7]);
});

test("the card is 1200 x 630 with the pet lit on a black screen", () => {
  const rgb = drawOgImage();
  assert.equal(rgb.length, OG_W * OG_H * 3);
  const at = (x: number, y: number) => [
    ...rgb.subarray((y * OG_W + x) * 3, (y * OG_W + x) * 3 + 3),
  ];
  // The bench top along the bottom, the shell of the device, and on the
  // screen the gap beside the first column of dots, which is never lit.
  assert.deepEqual(at(600, OG_H - 2), [11, 18, 34]);
  assert.deepEqual(at(70, 300), [21, 23, 29]);
  assert.deepEqual(at(105, 300), [0, 0, 0]);
  // The mat is blue all the way to the right edge.
  const [r, g, b] = at(OG_W - 3, 100);
  assert.ok(b! > r! && b! > g!, "the mat is blue");
  // The screen holds a few thousand lit dots in more than a few colours.
  const seen = new Set<string>();
  let lit = 0;
  for (let y = 60; y < 540; y += 6) {
    for (let x = 100; x < 580; x += 6) {
      const px = at(x + 2, y + 2);
      if (px.some((v) => v !== 0)) lit++;
      seen.add(px.join());
    }
  }
  assert.ok(lit > 1500, `${lit} lit dots`);
  assert.ok(seen.size > 8, `${seen.size} colours`);
});

test("the build's file is that card, the same on every run", () => {
  const a = ogPng();
  const b = ogPng();
  assert.deepEqual(a, b);
  const head = chunksOf(a)[0]!.body;
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  assert.equal(view.getUint32(0), OG_W);
  assert.equal(view.getUint32(4), OG_H);
});

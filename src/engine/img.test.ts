// The picture helpers the pet is composed with, each on a picture small
// enough to read: half, scale2x, turn, the sticker edge, the rim light.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bounds,
  createImg,
  half,
  imgOn,
  rimLight,
  scale2x,
  sticker,
  turn,
  type Img,
} from "./img.ts";
import { PX } from "./types.ts";

/** A picture from rows of digits; a dot is a clear pixel. */
function pic(rows: string[]): Img {
  const img = createImg(rows[0]!.length, rows.length);
  rows.forEach((row, y) => {
    assert.equal(row.length, img.w, "rows of one picture are equally long");
    [...row].forEach((ch, x) => {
      if (ch !== ".") img.data[y * img.w + x] = Number.parseInt(ch, 36);
    });
  });
  return img;
}

function rowsOf(img: Img): string[] {
  const rows: string[] = [];
  for (let y = 0; y < img.h; y++) {
    let row = "";
    for (let x = 0; x < img.w; x++) {
      const c = img.data[y * img.w + x]!;
      row += c === PX.Clear ? "." : c.toString(36);
    }
    rows.push(row);
  }
  return rows;
}

test("half takes the commonest colour of each block of four", () => {
  const src = pic(["1122..3.", "1122....", "1223..45", "1123.4.."]);
  // Block by block: solid, solid, empty, one pixel (too little to keep);
  // three of a kind, a tie (the first wins), one pixel, two different
  // (the first wins).
  assert.deepEqual(rowsOf(half(src)), ["12..", "12.4"]);
  assert.deepEqual(rowsOf(half(pic([".44.", ".44."]))), ["44"]);
});

test("half rounds an odd size up and keeps what is on the last line", () => {
  const out = half(pic(["111", "111", "111"]));
  assert.equal(out.w, 2);
  assert.equal(out.h, 2);
  // The last column and row hold two pixels of four, the corner only one.
  assert.deepEqual(rowsOf(out), ["11", "1."]);
});

test("scale2x doubles a picture without inventing a colour", () => {
  const src = pic(["......", ".1122.", ".1122.", ".33...", "......"]);
  const out = scale2x(src);
  assert.equal(out.w, src.w * 2);
  assert.equal(out.h, src.h * 2);
  const colours = new Set(out.data);
  assert.deepEqual(
    [...colours].sort((a, b) => a - b),
    [1, 2, 3, PX.Clear],
  );
  // A straight edge stays straight and a seam between two colours stays
  // a seam; only an outer corner loses its one sharp pixel.
  assert.deepEqual(bounds(out), { x0: 2, y0: 2, x1: 9, y1: 7 });
  assert.deepEqual(rowsOf(out).slice(2, 6), [
    "...111222...",
    "..11112222..",
    "..11112222..",
    "..1111222...",
  ]);
});

test("scale2x smooths a stair instead of doubling its steps", () => {
  const src = pic(["......", ".1....", ".11...", ".111..", ".1111.", "......"]);
  // Plain doubling leaves steps two pixels high (2, 2, 4, 4, 6, 6, 8, 8
  // wide). The rule fills the inner corner of each step and rounds the
  // two sharp corners at the foot.
  assert.deepEqual(rowsOf(scale2x(src)), [
    "............",
    "............",
    "..11........",
    "..111.......",
    "..111.......",
    "..11111.....",
    "..11111.....",
    "..1111111...",
    "..11111111..",
    "...1111111..",
    "............",
    "............",
  ]);
});

test("a quarter turn puts the top edge on the right", () => {
  const src = pic(["123", "4.6"]);
  const once = turn(src);
  assert.deepEqual(rowsOf(once), ["41", ".2", "63"]);
  assert.equal(once.w, src.h);
  assert.equal(once.h, src.w);
  const round = turn(turn(turn(once)));
  assert.deepEqual(rowsOf(round), rowsOf(src));
});

test("the sticker edge is one pixel round the shape, soft at the corners", () => {
  const img = pic([".....", ".....", "..1..", ".....", "....."]);
  sticker(img, 9);
  assert.deepEqual(rowsOf(img), [".....", "..9..", ".919.", "..9..", "....."]);
  // Done again it grows by one more, and only one: an edge pixel of this
  // pass never grows an edge of its own.
  sticker(img, 8);
  assert.deepEqual(rowsOf(img), ["..8..", ".898.", "89198", ".898.", "..8.."]);
});

test("the sticker edge fills a one pixel gap and leaves the shape alone", () => {
  const img = pic([".......", ".11.22.", ".11.22.", "......."]);
  sticker(img, 9);
  assert.deepEqual(rowsOf(img), [".99.99.", "9119229", "9119229", ".99.99."]);
});

test("the rim light falls on the left and upper edge of the silhouette", () => {
  const img = pic([".....", ".222.", ".222.", ".222.", "....."]);
  const lift = pic(["55555", "55555", "55555", "55555", "55555"]);
  rimLight(img, lift);
  assert.deepEqual(rowsOf(img), [".....", ".555.", ".522.", ".522.", "....."]);
});

test("the rim light takes only what the lift holds, hole edges included", () => {
  const img = pic(["2222", "2.22", "2222", "2222"]);
  const lift = pic(["7.77", "7777", "777.", "7777"]);
  rimLight(img, lift);
  // The picture's own border counts as open. Right of the hole and under
  // it the silhouette is lit too; a clear lift pixel changes nothing.
  assert.deepEqual(rowsOf(img), ["7277", "7.72", "7722", "7222"]);
});

test("a buffer handed in is the one that is used, cleared first", () => {
  const src = pic(["12", "34"]);
  const buf = new Uint8Array(64).fill(5);
  for (const out of [scale2x(src, buf), half(src, buf), turn(src, buf)]) {
    assert.equal(out.data.buffer, buf.buffer);
    assert.equal(out.data.length, out.w * out.h);
  }
  assert.deepEqual(rowsOf(turn(src, buf)), ["31", "42"]);
  const blank = imgOn(buf, 3, 2);
  assert.deepEqual(rowsOf(blank), ["...", "..."]);
});

// A sensor button rests while its sensor is asked, so the ask has to end
// in a yes or a no, whatever the sensor does.

import assert from "node:assert/strict";
import { test } from "node:test";

import { answer } from "./ask.ts";

test("a sensor's yes and no come through as they are", async () => {
  assert.equal(await answer(async () => true), true);
  assert.equal(await answer(async () => false), false);
});

test("an ask that rejects is a no", async () => {
  assert.equal(
    await answer(() => Promise.reject(new Error("no device"))),
    false,
  );
});

test("an ask that throws before it returns a promise is a no", async () => {
  const ask = (): Promise<boolean> => {
    throw new TypeError("not a function here");
  };
  assert.equal(await answer(ask), false);
});

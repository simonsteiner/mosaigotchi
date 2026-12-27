// What the speech engine is given to read.

import assert from "node:assert/strict";
import { test } from "node:test";

import { spoken } from "./voice.ts";

test("a take in capitals is read as a sentence, not spelled out", () => {
  assert.equal(spoken("PIGEONS KNOW THINGS"), "Pigeons know things");
  assert.equal(spoken("ÄPFEL SIND OK"), "Äpfel sind ok");
});

test("a written line stays as it is", () => {
  const line = "I see a light. It is U S B C.";
  assert.equal(spoken(line), line);
  assert.equal(spoken(""), "");
});

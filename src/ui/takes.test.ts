// The lab's report on the inside jokes says what the engine really did
// with the lines: the engine cleans them here, as in the page.

import assert from "node:assert/strict";
import { test } from "node:test";

import { cleanTakes } from "../engine/persist.ts";
import { TAKE_CHARS, TAKES_MAX, takesStatus } from "./takes.ts";

function report(raw: string): string {
  return takesStatus(raw, cleanTakes(raw));
}

test("the limits are the engine's own", () => {
  assert.ok(TAKES_MAX >= 1);
  assert.ok(TAKE_CHARS >= 12);
  const lines = Array.from({ length: TAKES_MAX + 3 }, (_, i) => `LINE ${i}`);
  assert.equal(cleanTakes(lines.join("\n")).length, TAKES_MAX);
  assert.equal(cleanTakes("B".repeat(TAKE_CHARS + 9))[0]?.length, TAKE_CHARS);
});

test("lines that all fit are counted and nothing else is said", () => {
  assert.equal(report("soup is a drink"), "Saved 1 line.");
  assert.equal(report("one\ntwo\n\n  \nthree\n"), "Saved 3 lines.");
});

test("an empty field and a field of nothing drawable say so", () => {
  assert.equal(report(""), "Nothing saved; the pet keeps its own takes.");
  assert.equal(report(" \n\n"), "Nothing saved; the pet keeps its own takes.");
  assert.equal(
    report("###\n^^^"),
    "Nothing there the screen can show; the pet keeps its own takes.",
  );
});

test("lines past the limit are reported as dropped", () => {
  const lines = Array.from({ length: TAKES_MAX + 2 }, (_, i) => `TAKE ${i}`);
  assert.equal(
    report(lines.join("\n")),
    `Saved ${TAKES_MAX} of ${TAKES_MAX + 2} lines. The pet takes ${TAKES_MAX} at most.`,
  );
});

test("a line that was cut is reported with the length it was cut at", () => {
  const long = "A REALLY LONG TAKE ".repeat(4);
  assert.ok(long.trim().length > TAKE_CHARS);
  assert.equal(
    report(`short\n${long}`),
    `Saved 2 lines. 1 was cut at ${TAKE_CHARS} characters.`,
  );
  assert.equal(
    report(`${long}\n${long}`),
    `Saved 2 lines. 2 were cut at ${TAKE_CHARS} characters.`,
  );
});

test("seven lines with a long one say all of it", () => {
  const long = "X".repeat(TAKE_CHARS + 5);
  const lines = ["a", long, "c", "d", "e", "f", "g"];
  assert.equal(
    report(lines.join("\n")),
    `Saved ${TAKES_MAX} of 7 lines. The pet takes ${TAKES_MAX} at most. 1 was cut at ${TAKE_CHARS} characters.`,
  );
});

test("a line of nothing drawable is counted apart from the dropped ones", () => {
  assert.equal(
    report("one\n###\ntwo"),
    "Saved 2 of 3 lines. 1 had nothing the screen can show.",
  );
});

test("a long line past the limit is not reported as cut", () => {
  const long = "X".repeat(TAKE_CHARS + 5);
  const lines = [...Array.from({ length: TAKES_MAX }, () => "ok"), long];
  assert.ok(!report(lines.join("\n")).includes("cut"));
});

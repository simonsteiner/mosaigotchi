// The owner's inside jokes, as the lab reports on them: how many lines
// went in, how many the pet took, and what happened to the rest. The
// limits are the engine's own, asked of the engine, so the page never
// states a number the engine does not hold.

import { hasGlyph } from "../engine/font.ts";
import { cleanTakes } from "../engine/persist.ts";

/** How many lines the pet takes. */
export const TAKES_MAX = cleanTakes(
  Array.from({ length: 99 }, () => "A").join("\n"),
).length;

/** How long a line may be on the screen. */
export const TAKE_CHARS = cleanTakes("A".repeat(999))[0]?.length ?? 0;

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** What the screen could draw of a line, before any cut. */
function drawable(line: string): string {
  return [...line.toUpperCase()].filter(hasGlyph).join("").trim();
}

/**
 * One sentence or more on what became of the text field's lines: `raw` is
 * what was typed, `kept` what the simulator holds after cleaning it.
 */
export function takesStatus(raw: string, kept: readonly string[]): string {
  const typed = raw.split(/\r?\n/).filter((line) => line.trim() !== "");
  const shown = typed.map(drawable).filter((line) => line !== "");
  const blank = typed.length - shown.length;
  if (kept.length === 0) {
    return typed.length === 0
      ? "Nothing saved; the pet keeps its own takes."
      : "Nothing there the screen can show; the pet keeps its own takes.";
  }
  const cut = shown
    .slice(0, kept.length)
    .filter((line) => line.length > TAKE_CHARS).length;
  const parts =
    kept.length === typed.length
      ? [`Saved ${count(kept.length, "line", "lines")}.`]
      : [`Saved ${kept.length} of ${count(typed.length, "line", "lines")}.`];
  if (shown.length > kept.length) {
    parts.push(`The pet takes ${TAKES_MAX} at most.`);
  }
  if (blank > 0) {
    parts.push(`${blank} had nothing the screen can show.`);
  }
  if (cut > 0) {
    parts.push(
      `${cut} ${cut === 1 ? "was" : "were"} cut at ${TAKE_CHARS} characters.`,
    );
  }
  return parts.join(" ");
}

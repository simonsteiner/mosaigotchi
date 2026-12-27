// Turns the speech engine's sound into the rate the speaker runs at, a
// block at a time, with no seam between blocks. The page does it itself:
// a browser resamples every buffer on its own, and a line comes in many,
// so the joints would click. Reading the sound faster than it was made is
// also what makes a voice sound smaller.

export interface Resampler {
  /** The sound that `block` completes, at the speaker's rate. */
  push(block: Int16Array): Float32Array;
}

const FULL_SCALE = 32768;

/** `step`: how many samples of the input one sample of the output is. */
export function createResampler(step: number, gain: number): Resampler {
  /** The last three samples of the blocks so far: the curve needs four. */
  let tail = new Float32Array(3);
  /** Where the next output sample lies, counted from tail[1]. */
  let at = 0;

  return {
    push(block) {
      const x = new Float32Array(tail.length + block.length);
      x.set(tail);
      for (let i = 0; i < block.length; i++) {
        x[tail.length + i] = (block[i] ?? 0) / FULL_SCALE;
      }
      const out: number[] = [];
      // A point between x[i] and x[i + 1] takes one more on either side.
      for (;;) {
        const i = 1 + Math.floor(at);
        if (i + 2 >= x.length) break;
        const f = at - Math.floor(at);
        const a = x[i - 1] ?? 0;
        const b = x[i] ?? 0;
        const c = x[i + 1] ?? 0;
        const d = x[i + 2] ?? 0;
        // Catmull-Rom: a smooth curve through the samples.
        const v =
          b +
          0.5 *
            f *
            (c -
              a +
              f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
        // A gentle ceiling, so a loud syllable rounds off and never cracks.
        out.push(Math.tanh(v * gain));
        at += step;
      }
      at -= block.length;
      tail = x.slice(-3);
      return Float32Array.from(out);
    },
  };
}

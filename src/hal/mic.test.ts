// The microphone's ask against stand-ins for the browser: whatever goes
// wrong, enable() answers false instead of rejecting, closes a microphone
// it had opened, and leaves nothing behind for the next try.

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createMic } from "./mic.ts";

/** A stream of one track that counts how often it was stopped. */
function fakeStream() {
  const seen = { stops: 0 };
  const stream = {
    getTracks: () => [{ stop: () => seen.stops++ }],
  } as unknown as MediaStream;
  return { stream, seen };
}

interface ContextFaults {
  /** createMediaStreamSource throws, as Firefox does on two sample rates. */
  source?: boolean;
  /** createAnalyser throws, with the source made and not yet connected. */
  analyser?: boolean;
  /** The source's connect throws. */
  connect?: boolean;
}

/** An AudioContext whose analyser hears a steady signal of `level`. */
function fakeContext(faults: ContextFaults = {}, level = 0.1) {
  const seen = { disconnects: 0 };
  const ctx = {
    createMediaStreamSource() {
      if (faults.source) throw new Error("sample rates differ");
      return {
        connect() {
          if (faults.connect) throw new Error("no connection");
        },
        disconnect: () => seen.disconnects++,
      };
    },
    createAnalyser() {
      if (faults.analyser) throw new Error("no analyser");
      return {
        fftSize: 0,
        getFloatTimeDomainData: (into: Float32Array) => into.fill(level),
      };
    },
  } as unknown as AudioContext;
  return { ctx, seen };
}

/** Puts `getUserMedia` where the microphone looks for it. */
function browserGives(getUserMedia: (() => Promise<MediaStream>) | null): void {
  Object.defineProperty(globalThis.navigator, "mediaDevices", {
    value: getUserMedia ? { getUserMedia } : undefined,
    configurable: true,
  });
}

afterEach(() => browserGives(null));

test("a microphone that is granted and wired up is on and reads a level", async () => {
  const { stream, seen } = fakeStream();
  browserGives(async () => stream);
  const mic = createMic(() => fakeContext().ctx);

  assert.equal(await mic.enable(), true);
  assert.equal(mic.on(), true);
  // RMS of a steady 0.1, times the gain of 4.
  assert.ok(Math.abs(mic.level() - 0.4) < 1e-6);
  assert.equal(seen.stops, 0);
});

test("a refused microphone is a no, not a rejection", async () => {
  browserGives(() => Promise.reject(new Error("NotAllowedError")));
  const mic = createMic(() => fakeContext().ctx);

  assert.equal(await mic.enable(), false);
  assert.equal(mic.on(), false);
  assert.equal(mic.level(), 0);
});

test("without a context or a browser that has microphones, nothing is asked", async () => {
  let asked = 0;
  const { stream } = fakeStream();
  browserGives(async () => (asked++, stream));
  assert.equal(await createMic(() => null).enable(), false);
  assert.equal(asked, 0);

  browserGives(null);
  assert.equal(await createMic(() => fakeContext().ctx).enable(), false);
});

for (const fault of ["source", "analyser", "connect"] as const) {
  test(`granted, then the ${fault} throws: a no, and the microphone is closed again`, async () => {
    const { stream, seen } = fakeStream();
    browserGives(async () => stream);
    const { ctx, seen: wires } = fakeContext({ [fault]: true });
    const mic = createMic(() => ctx);

    assert.equal(await mic.enable(), false);
    assert.equal(mic.on(), false);
    assert.equal(mic.level(), 0);
    // The browser shows the microphone as in use until its track stops,
    // and a source that was made is taken off the context again.
    const made = fault === "source" ? 0 : 1;
    assert.deepEqual([seen.stops, wires.disconnects], [1, made]);

    // Nothing of the failed try was kept: there is nothing left to close.
    mic.dispose();
    assert.deepEqual([seen.stops, wires.disconnects], [1, made]);
  });
}

test("a try after a failed one starts from nothing", async () => {
  const first = fakeStream();
  const second = fakeStream();
  const streams = [first.stream, second.stream];
  browserGives(async () => streams.shift()!);
  const contexts = [fakeContext({ source: true }).ctx, fakeContext().ctx];
  const mic = createMic(() => contexts.shift()!);

  assert.equal(await mic.enable(), false);
  assert.equal(await mic.enable(), true);
  assert.equal(mic.on(), true);

  // What dispose() closes is the second microphone; the first is long shut.
  mic.dispose();
  assert.equal(mic.on(), false);
  assert.deepEqual([first.seen.stops, second.seen.stops], [1, 1]);
});

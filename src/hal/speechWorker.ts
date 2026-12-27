// The pet's speaking voice, off the page's thread: loads the speech engine
// (starchy, built to WebAssembly by tools/voice/) and its two data files
// from our own site, then turns lines into sound. Nothing it is given
// leaves this worker except as sound.

import { fitSpeed, settingsOf, type VoiceSettings } from "../engine/voices.ts";
import { createResampler, type Resampler } from "./resample.ts";
import type { FromSpeech, ToSpeech } from "./speech.ts";

/** What the engine makes; the resampler takes it from there. */
const ENGINE_HZ = 24000;
/** Sound goes out in pieces of this long, the first one sooner. */
const FIRST_S = 0.06;
const PIECE_S = 0.2;

/** The part of the Emscripten module this file uses. */
interface Engine {
  HEAPU8: Uint8Array;
  stringToNewUTF8(text: string): number;
  _malloc(bytes: number): number;
  _free(at: number): void;
  _starchy_load(model: number, n: number, words: number, k: number): number;
  _starchy_voice(
    a: number,
    b: number,
    share: number,
    shift: number,
    widen: number,
  ): number;
  _starchy_measure(text: number, speed: number): number;
  _starchy_speak(text: number, v: number, speed: number, hz: number): number;
}
type CreateEngine = (options: {
  onPcm(pcm: Int16Array): void;
  print(text: string): void;
  printErr(text: string): void;
}) => Promise<Engine>;

const scope = self as unknown as {
  postMessage(message: FromSpeech, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent<ToSpeech>) => void) | null;
};

let engine: Engine | null = null;
let sink: (pcm: Int16Array) => void = () => {};
let next: (ToSpeech & { kind: "say" }) | null = null;

/**
 * One of the data files, which are stored compressed. A server that knows
 * the ending (astro dev) has the browser unpack them already, so the bytes
 * say what is left to do, not the name.
 */
async function unpack(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const file = new Uint8Array(await res.arrayBuffer());
  if (file[0] !== 0x1f || file[1] !== 0x8b) return file;
  const plain = new Blob([file])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(plain).arrayBuffer());
}

async function load(base: string): Promise<void> {
  const [glue, model, words] = await Promise.all([
    // Not a module of ours for the bundler to follow: a file we serve.
    import(/* @vite-ignore */ `${base}starchy.js`) as Promise<{
      default: CreateEngine;
    }>,
    unpack(`${base}voices.tvq.gz`),
    unpack(`${base}phonemizer.bin.gz`),
  ]);
  const made = await glue.default({
    onPcm: (pcm) => sink(pcm),
    print: () => {},
    printErr: () => {},
  });
  // Both files stay where they are put: the engine reads them in place.
  const put = (bytes: Uint8Array): number => {
    const at = made._malloc(bytes.length);
    made.HEAPU8.set(bytes, at);
    return at;
  };
  const code = made._starchy_load(
    put(model),
    model.length,
    put(words),
    words.length,
  );
  if (code !== 0) throw new Error(`the voice did not load (${code})`);
  engine = made;
}

/** The speed the engine is asked for, once the line fits its scene. */
function speedFor(
  e: Engine,
  text: number,
  s: VoiceSettings,
  room: number,
): number {
  // Played faster, so spoken slower by as much.
  const speed = fitSpeed(s.speed / s.play, 0, 0);
  const ms = e._starchy_measure(text, speed) / s.play;
  return fitSpeed(speed, ms, room);
}

function collect(id: number, hz: number, resampler: Resampler) {
  let parts: Float32Array[] = [];
  let have = 0;
  let want = FIRST_S * hz;
  function flush(): void {
    if (have === 0) return;
    const samples = new Float32Array(have);
    let at = 0;
    for (const part of parts) {
      samples.set(part, at);
      at += part.length;
    }
    parts = [];
    have = 0;
    want = PIECE_S * hz;
    scope.postMessage({ kind: "sound", id, samples }, [samples.buffer]);
  }
  return {
    add(pcm: Int16Array): void {
      const part = resampler.push(pcm);
      parts.push(part);
      have += part.length;
      if (have >= want) flush();
    },
    flush,
  };
}

function speak(): void {
  const line = next;
  next = null;
  if (!engine || !line) return;
  const s = settingsOf(line.voice);
  const step = (ENGINE_HZ * s.play) / line.hz;
  const out = collect(line.id, line.hz, createResampler(step, s.gain));
  sink = out.add;
  engine._starchy_voice(...s.mix, s.shift + line.lift, s.widen);
  const text = engine.stringToNewUTF8(line.text);
  const speed = speedFor(engine, text, s, line.room);
  engine._starchy_speak(text, 0, speed, ENGINE_HZ);
  engine._free(text);
  out.flush();
}

scope.onmessage = ({ data }) => {
  if (data.kind === "load") {
    load(data.base).then(
      () => scope.postMessage({ kind: "ready" }),
      (e: unknown) => scope.postMessage({ kind: "failed", why: String(e) }),
    );
    return;
  }
  // A line is made in one go, so more may have queued up meanwhile: only
  // the last one is still wanted.
  if (!next) setTimeout(speak, 0);
  next = data;
};

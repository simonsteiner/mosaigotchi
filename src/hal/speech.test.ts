// The page's side of the voice against a stand-in for the worker: what it
// takes for a failure, and whether it can start again after one.

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { VOICE_EXAMPLES } from "../engine/voices.ts";
import { createSpeech, type FromSpeech, type ToSpeech } from "./speech.ts";

class FakeWorker extends EventTarget {
  static made: FakeWorker[] = [];
  readonly got: ToSpeech[] = [];
  ended = false;
  constructor() {
    super();
    FakeWorker.made.push(this);
  }
  postMessage(m: ToSpeech): void {
    this.got.push(m);
  }
  terminate(): void {
    this.ended = true;
  }
  tell(data: FromSpeech): void {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

const LINE = {
  text: "Hello.",
  voice: VOICE_EXAMPLES[0]!.voice,
  lift: 0,
  room: 0,
};

function rig() {
  let pieces = 0;
  const node = { connect() {}, disconnect() {}, start() {}, stop() {} };
  const context = {
    state: "running",
    sampleRate: 48000,
    currentTime: 1,
    createGain: () => ({ ...node, gain: { value: 1, setTargetAtTime() {} } }),
    createBuffer: () => ({
      duration: 0.1,
      getChannelData: () => ({ set() {} }),
    }),
    createBufferSource() {
      pieces++;
      return { ...node };
    },
  } as unknown as AudioContext;
  const settled: boolean[] = [];
  const speech = createSpeech(
    () => context,
    (lost) => settled.push(lost),
  );
  return { speech, settled, pieces: () => pieces };
}

const worker = () => FakeWorker.made.at(-1)!;
const sound = (id: number): FromSpeech => {
  return { kind: "sound", id, samples: new Float32Array(8) };
};

beforeEach((t) => {
  FakeWorker.made = [];
  Object.assign(globalThis, {
    Worker: FakeWorker,
    location: { href: "http://localhost/" },
  });
  if ("mock" in t) t.mock.method(console, "warn", () => {});
});

test("only pieces of the line asked for last are played", () => {
  const r = rig();
  r.speech.load();
  worker().tell({ kind: "ready" });
  assert.ok(r.speech.say(LINE));
  assert.ok(r.speech.say(LINE));
  const ids = worker().got.flatMap((m) => (m.kind === "say" ? [m.id] : []));
  worker().tell(sound(ids[0]!));
  assert.equal(r.pieces(), 0);
  worker().tell(sound(ids[1]!));
  assert.equal(r.pieces(), 1);
});

test("a worker that breaks on a line is a failure, and the line is lost", () => {
  const r = rig();
  r.speech.load();
  worker().tell({ kind: "ready" });
  r.speech.say(LINE);
  worker().dispatchEvent(new Event("error"));
  assert.equal(r.speech.state(), "failed");
  assert.ok(worker().ended);
  assert.equal(r.speech.say(LINE), false);
  assert.deepEqual(r.settled, [false, true]);
});

test("a line that was heard in part is not lost", () => {
  const r = rig();
  r.speech.load();
  worker().tell({ kind: "ready" });
  r.speech.say(LINE);
  const said = worker().got.find((m) => m.kind === "say")!;
  worker().tell(sound(said.id));
  worker().dispatchEvent(new Event("error"));
  assert.deepEqual(r.settled, [false, false]);
});

test("after a failed download a new worker tries again", () => {
  const r = rig();
  r.speech.load();
  worker().tell({ kind: "failed", why: "HTTP 503" });
  assert.equal(r.speech.state(), "failed");
  r.speech.load();
  r.speech.load();
  assert.equal(FakeWorker.made.length, 2);
  worker().tell({ kind: "ready" });
  assert.equal(r.speech.state(), "ready");
});

test("a voice that was disposed of stays away", () => {
  const r = rig();
  r.speech.dispose();
  r.speech.load();
  assert.equal(FakeWorker.made.length, 0);
});

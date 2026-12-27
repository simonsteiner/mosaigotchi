// What the speech engine is given to read, and when the pet speaks, waits
// or babbles, with a stand-in for the engine.

import assert from "node:assert/strict";
import { test } from "node:test";

import { VOICE_EXAMPLES } from "../engine/voices.ts";
import type { Speech, SpeechState } from "./speech.ts";
import { createVoice, spoken, type Utterance } from "./voice.ts";

test("a take in capitals is read as a sentence, not spelled out", () => {
  assert.equal(spoken("PIGEONS KNOW THINGS"), "Pigeons know things");
  assert.equal(spoken("ÄPFEL SIND OK"), "Äpfel sind ok");
});

test("a written line stays as it is", () => {
  const line = "I see a light. It is U S B C.";
  assert.equal(spoken(line), line);
  assert.equal(spoken(""), "");
});

const line = (text: string): Utterance => {
  return { text, voice: VOICE_EXAMPLES[0]!.voice, pitch: 1, room: 0 };
};

/** A voice over an engine whose loading and failing the test decides. */
function rig() {
  let state: SpeechState = "idle";
  let settled: (lost: boolean) => void = () => {};
  const said: string[] = [];
  const log = { loads: 0, beeps: 0 };
  const speech: Speech = {
    load() {
      if (state === "loading" || state === "ready") return;
      state = "loading";
      log.loads++;
    },
    state: () => state,
    say({ text }) {
      if (state !== "ready") return false;
      said.push(text);
      return true;
    },
    stop() {},
    dispose() {},
  };
  const voice = createVoice(
    {
      context: () => null,
      tone() {
        log.beeps++;
        return null;
      },
    },
    (_context, onSettled) => {
      settled = onSettled;
      return speech;
    },
  );
  return {
    voice,
    said,
    log,
    settle(next: "ready" | "failed", lost = false) {
      state = next;
      settled(lost);
    },
  };
}

test("the pet babbles until the voice is there, then speaks", () => {
  const r = rig();
  r.voice.unlock();
  r.voice.say(line("Hello."));
  assert.equal(r.log.beeps, 5);
  r.settle("ready");
  assert.deepEqual(r.said, [], "a line of its own is not said again");
  r.voice.say(line("Still here."));
  assert.deepEqual(r.said, ["Still here."]);
});

test("a line the owner asked for waits, whatever the pet says", () => {
  const r = rig();
  r.voice.hear(line("Try me."));
  assert.equal(r.log.beeps, 0);
  r.voice.say(line("Whoa."));
  r.settle("ready");
  assert.deepEqual(r.said, ["Try me."]);
});

test("a waiting line goes when the trying or the sound is over", () => {
  for (const end of [
    (r: ReturnType<typeof rig>) => r.voice.forget(),
    (r: ReturnType<typeof rig>) => r.voice.stop(),
    (r: ReturnType<typeof rig>) => r.voice.setMuted(true),
    (r: ReturnType<typeof rig>) => r.voice.setMode("off"),
  ]) {
    const r = rig();
    r.voice.hear(line("Try me."));
    end(r);
    r.settle("ready");
    assert.deepEqual(r.said, []);
    assert.equal(r.log.beeps, 0);
  }
});

test("a failed voice babbles, and asking for a line tries again", () => {
  const r = rig();
  r.voice.hear(line("Try me."));
  r.settle("failed");
  assert.equal(r.log.beeps, 5);
  r.voice.say(line("Hm."));
  assert.equal(r.log.loads, 1, "the pet's own lines do not fetch it");
  r.voice.hear(line("Try me."));
  assert.equal(r.log.loads, 2);
  r.settle("ready");
  assert.deepEqual(r.said, ["Try me."]);
});

test("a line that breaks the engine is babbled", () => {
  const r = rig();
  r.voice.unlock();
  r.settle("ready");
  r.voice.say(line("Boom."));
  assert.equal(r.log.beeps, 0);
  r.settle("failed", true);
  assert.equal(r.log.beeps, 4);
});

test("nothing is fetched or heard with the sound off", () => {
  const r = rig();
  r.voice.setMuted(true);
  r.voice.unlock();
  r.voice.hear(line("Try me."));
  r.voice.say(line("Hello."));
  assert.deepEqual([r.log.loads, r.log.beeps], [0, 0]);
  r.voice.setMuted(false);
  assert.equal(r.log.loads, 1);
});

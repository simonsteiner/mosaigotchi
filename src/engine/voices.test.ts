// A voice is plain data: every ready-made one is made of what the tables
// offer, whatever a save or a form hands in comes out as a voice the
// speech engine takes, and a line is hurried only when its scene is short.

import assert from "node:assert/strict";
import { test } from "node:test";

import { SCRIPTS, VOICE_LINES } from "./dialogue.ts";
import { EXAMPLES } from "./looks.ts";
import { restore, serialize } from "./persist.ts";
import { adopt, roomOf } from "./petFsm.ts";
import { createModel } from "./model.ts";
import { LOOK, pet, run } from "./testKit.ts";
import { PetState, type Effect } from "./types.ts";
import {
  DEFAULT_VOICE,
  DIALS,
  DIAL_MAX,
  SPEED_MAX,
  SPEED_MIN,
  TONES,
  VOICES,
  VOICE_EXAMPLES,
  cleanVoice,
  fitSpeed,
  randomVoice,
  sameVoice,
  settingsOf,
  type PetVoice,
} from "./voices.ts";

type Said = Extract<Effect, { kind: "say" }>;
const said = (out: Effect[]): Said[] => out.filter((e) => e.kind === "say");

/** Every tone with every dial at both of its ends. */
function extremes(): PetVoice[] {
  return TONES.flatMap(({ id }) =>
    Array.from({ length: 2 ** DIALS.length }, (_, bits) => {
      const v = { ...DEFAULT_VOICE, tone: id };
      DIALS.forEach((d, i) => (v[d.key] = (bits >> i) & 1 ? DIAL_MAX : 0));
      return v;
    }),
  );
}

test("the ready-made voices are valid, and no two are the same", () => {
  for (const ex of VOICE_EXAMPLES) {
    assert.deepEqual(cleanVoice(ex.voice), ex.voice, ex.id);
    const twins = VOICE_EXAMPLES.filter((x) => sameVoice(x.voice, ex.voice));
    assert.equal(twins.length, 1, ex.id);
  }
});

test("every starter pet has a tone of its own", () => {
  const tones = EXAMPLES.map((ex) => ex.voice.tone);
  assert.equal(new Set(tones).size, EXAMPLES.length);
});

test("no label says who a voice is for", () => {
  const coded = /\b(boy|girl|man|woman|male|female|his|her|ladies|mens)\b/i;
  const labels = [...TONES, ...DIALS, ...VOICE_EXAMPLES].map((x) => x.label);
  for (const label of labels) assert.doesNotMatch(label, coded);
});

test("the speech engine takes every voice the dials can make", () => {
  for (const v of extremes()) {
    const s = settingsOf(v);
    const [a, b, share] = s.mix;
    assert.ok(a >= 0 && a < 8 && b >= 0 && b < 8 && share >= 0 && share <= 1);
    assert.ok(Math.abs(s.shift) <= 0.5, "the pitch");
    assert.ok(s.widen >= -1 && s.widen <= 1, "the melody");
    const speed = fitSpeed(s.speed / s.play, 9000, 1000);
    assert.ok(speed >= SPEED_MIN && speed <= SPEED_MAX, "the speed");
  }
});

test("a dial's middle leaves the tone as it is", () => {
  const s = settingsOf({ tone: "tin", pitch: 5, size: 5, life: 5, pace: 5 });
  assert.equal(s.shift, 0);
  assert.equal(s.play, 1);
  assert.equal(s.widen, 0);
});

test("a line is hurried only when it would outlast its scene", () => {
  assert.equal(fitSpeed(1.2, 900, 1000), 1.2);
  assert.equal(fitSpeed(1.2, 5000, 0), 1.2, "nothing waits for it");
  const hurried = fitSpeed(1.2, 1200, 1000);
  assert.ok(hurried >= 1.2 * 1.2 && hurried < 1.2 * 1.3);
  assert.equal(fitSpeed(1, 9000, 1000), 1.5, "but not past understanding");
});

test("cleanVoice repairs whatever it is handed", () => {
  for (const raw of [null, undefined, 7, "tin", [], {}]) {
    assert.deepEqual(cleanVoice(raw), DEFAULT_VOICE);
  }
  const raw = { tone: "brass", pitch: 99, size: -3, life: NaN, pace: 6.4 };
  assert.deepEqual(cleanVoice(raw), {
    tone: DEFAULT_VOICE.tone,
    pitch: DIAL_MAX,
    size: 0,
    life: DEFAULT_VOICE.life,
    pace: 6,
  });
  assert.notEqual(cleanVoice(DEFAULT_VOICE), DEFAULT_VOICE, "a copy");
});

test("the same seed gives the same voice, and seeds differ", () => {
  const many = Array.from({ length: 60 }, (_, i) => randomVoice(i));
  many.forEach((v, i) => {
    assert.deepEqual(randomVoice(i), v);
    assert.deepEqual(cleanVoice(v), v);
  });
  assert.ok(new Set(many.map((v) => v.tone)).size > TONES.length / 2);
});

test("a voice is saved with the pet, and an old save gets one", () => {
  const m = createModel(3);
  assert.equal(adopt(m, "FIG", LOOK, [], VOICES.gruff.voice), true);
  const text = serialize(m, 1000);
  assert.deepEqual(restore(text, 1000, 1).voice, VOICES.gruff.voice);
  const old = JSON.parse(text) as Record<string, unknown>;
  delete old.voice;
  const back = restore(JSON.stringify(old), 1000, 1);
  assert.equal(back.name, "FIG");
  assert.deepEqual(back.voice, DEFAULT_VOICE);
});

test("the pet speaks with its voice and the visitor with its own", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const m = pet(PetState.Adore, seed);
    m.voice = VOICES.tiny.voice;
    const lines = said(run(m, 4000));
    assert.deepEqual(
      lines.map((e) => e.voice),
      [VOICES.tiny.voice],
    );

    const v = pet(PetState.Visit, seed);
    const talk = said(run(v, 7000));
    assert.equal(talk.length, 4);
    const visitor = EXAMPLES[v.visitor]!.voice;
    assert.notEqual(visitor.tone, v.voice.tone);
    assert.deepEqual(
      talk.map((e) => e.voice.tone),
      [v.voice.tone, visitor.tone, v.voice.tone, visitor.tone],
    );
  }
});

test("a line knows how long it has: until the next one or the end", () => {
  const visit = SCRIPTS[PetState.Visit];
  const rooms = visit.beats.flatMap((b, i) => (b.say ? roomOf(visit, i) : []));
  assert.deepEqual(rooms, [2000, 1500, 1300, 4900]);
  // Nothing waits for a line in a scene that holds.
  const shake = SCRIPTS[PetState.Shake];
  assert.equal(roomOf(shake, 1), 0);
});

test("the lines for trying a voice are the pet's own", () => {
  // A line is spoken from a beat, or from the row a beat fills in.
  const all = Object.values(SCRIPTS).flatMap((s) => [
    ...s.beats.map((b) => b.say),
    ...(s.variants ?? []).flat(),
    ...(s.specials ?? []).flatMap((sp) => sp.row),
  ]);
  for (const line of VOICE_LINES) assert.ok(all.includes(line), line);
});

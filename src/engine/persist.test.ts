// Saving and loading: a save comes back as the same pet, time away costs
// it what the same time awake would have, and anything that is not a valid
// save gives a fresh device instead of a half-restored pet.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_LOOK,
  EXAMPLES,
  LOOK_FIELDS,
  PLAIN_LOOK,
  cleanLook,
  cleanName,
  fallbackOf,
} from "./looks.ts";
import { createModel } from "./model.ts";
import { SCHEMA, cleanTakes, restore, serialize } from "./persist.ts";
import { step } from "./petFsm.ts";
import {
  AWAY_CAP_MS,
  DECAY_PER_S,
  GAG_MEMORY,
  RUNS_MAX,
  START_STATS,
  TICK_MS,
} from "./tuning.ts";
import { PetState, type Look, type PetModel } from "./types.ts";

const T0 = 1_800_000_000_000;

function saved(): PetModel {
  const m = createModel(99);
  m.name = "BÄRLI";
  m.look = { ...EXAMPLES[3]!.look };
  m.stats = { fullness: 80, affection: 70, ego: 60 };
  m.battery = 42;
  m.plugged = true;
  m.takes = ["CATS ARE LIQUID", "SOCKS ARE A LIE"];
  m.state = PetState.Idle;
  return m;
}

/** A save with some fields replaced, to test what restore() refuses. */
function tampered(patch: Record<string, unknown>): string {
  return JSON.stringify({ ...JSON.parse(serialize(saved(), T0)), ...patch });
}

function isFresh(m: PetModel): void {
  assert.equal(m.state, PetState.Boot);
  assert.equal(m.name, "");
  assert.equal(m.left, false);
  assert.deepEqual(m.stats, START_STATS);
  assert.deepEqual(m.takes, []);
  assert.equal(m.awayMs, 0);
}

test("a save round-trips the pet and comes back booting", () => {
  const before = saved();
  const text = serialize(before, T0);
  assert.equal(JSON.parse(text).schema, SCHEMA);
  assert.equal(SCHEMA, 3);

  const m = restore(text, T0, 5);
  assert.equal(m.state, PetState.Boot);
  assert.equal(m.name, "BÄRLI");
  assert.deepEqual(m.look, before.look);
  assert.deepEqual(m.stats, before.stats);
  assert.equal(m.battery, 42);
  assert.equal(m.plugged, true);
  assert.equal(m.left, false);
  assert.deepEqual(m.takes, before.takes);
  assert.equal(m.seed, before.seed, "a restored pet keeps its own random run");
  assert.equal(m.awayMs, 0);
});

test("no save, or one that does not parse, gives a fresh device", () => {
  for (const text of [null, "", "{oops", "null", "42", "[]", '"hello"', "{}"]) {
    isFresh(restore(text, T0, 5));
  }
  assert.equal(restore(null, T0, 5).seed, 5);
});

test("a save of another schema or shape gives a fresh device", () => {
  const bad: Record<string, unknown>[] = [
    { schema: 4 },
    { schema: "3" },
    { name: 7 },
    { look: null },
    { look: "mira" },
    { look: [] },
    { stats: "lots" },
    { stats: { fullness: 1, affection: 2 } },
    { stats: { fullness: 1, affection: 2, ego: null } },
    { battery: "full" },
    { savedAt: null },
  ];
  for (const patch of bad) {
    isFresh(restore(tampered(patch), T0, 5));
  }
});

test("a look field that names no option falls to off or plain", () => {
  const look = { ...EXAMPLES[3]!.look, skin: 99, hairStyle: "mullet" };
  const m = restore(tampered({ look: { ...look, extra: "x" } }), T0, 5);
  assert.equal(m.name, "BÄRLI");
  assert.deepEqual(m.look, {
    ...EXAMPLES[3]!.look,
    skin: PLAIN_LOOK.skin,
    hairStyle: "none",
  });
});

/** The id, when the field still offers it; else what cleanLook falls to. */
function kept(key: keyof Look, id: string): string {
  const field = LOOK_FIELDS.find((f) => f.key === key)!;
  return field.options.some((o) => o.id === id) ? id : fallbackOf(field);
}

function first(key: keyof Look): string | undefined {
  return LOOK_FIELDS.find((f) => f.key === key)?.options[0]?.id;
}

const V1_LOOK = {
  skin: 13,
  hair: 15,
  top: 7,
  legs: 10,
  hairStyle: "curls",
  glasses: true,
  beard: false,
  ears: false,
};

test("a schema 1 save keeps the pet and gets a look the parts can draw", () => {
  const m = restore(tampered({ schema: 1, look: V1_LOOK }), T0 + 60_000, 5);
  assert.equal(m.name, "BÄRLI");
  assert.equal(m.battery, 42);
  assert.equal(m.plugged, true);
  assert.deepEqual(m.takes, saved().takes);
  assert.equal(m.seed, saved().seed);
  assert.equal(m.awayMs, 60_000);
  const left = 80 - DECAY_PER_S.fullness * 60;
  assert.ok(Math.abs(m.stats.fullness - left) < 1e-6, "a minute's decay");
  assert.deepEqual(cleanLook(m.look), m.look, "every field names an option");
  assert.deepEqual(
    Object.keys(m.look).sort(),
    LOOK_FIELDS.map((f) => f.key).sort(),
    "one id for every field of the look table",
  );

  // What the old look said carries over where today's parts have a match.
  assert.equal(m.look.hairStyle, kept("hairStyle", "curls"));
  assert.notEqual(m.look.glasses, "none", "it wore glasses");
  assert.equal(m.look.facialHair, "none", "it had no beard");
  assert.equal(m.look.skin, first("skin"), "the lightest of the old tones");
  assert.equal(m.look.hair, kept("hair", "brown"));
  assert.equal(m.look.top, "green", "a green top");
  assert.equal(m.look.legs, "blue", "indigo legs");
  // What the old look could not say stays off where it can be off, and
  // is the plain look's otherwise.
  for (const key of ["headwear", "hearing", "mobility"] as const) {
    assert.equal(m.look[key], "none", key);
  }
  assert.equal(m.look.species, kept("species", "human"));
  assert.equal(m.look.build, PLAIN_LOOK.build);
  assert.equal(m.look.outfit, PLAIN_LOOK.outfit);
});

test("a schema 2 cat or plant looks as it did, whatever its save hid", () => {
  const v2 = (look: Partial<Record<keyof Look, string>>): Look =>
    restore(tampered({ schema: 2, look: { ...PLAIN_LOOK, ...look } }), T0, 5)
      .look;
  const hidden: Partial<Look> = {
    skin: "s6",
    build: "round",
    outfit: "hoodie",
    top: "red",
    legStyle: "skirt",
    legs: "mint",
    mobility: "wheelchair",
  };
  // A cat ignored its clothes, and showed its build and its chair.
  const cat = v2({ ...hidden, species: "cat" });
  assert.equal(cat.outfit, "kerchief");
  assert.equal(cat.legStyle, "socks");
  assert.equal(cat.legs, "red");
  assert.equal(cat.build, "round");
  assert.equal(cat.mobility, "wheelchair");
  // Its muzzle was the light shade of its fur, whatever the skin tone.
  const muzzles = { white: "s1", ginger: "s3", brown: "s4", darkbrown: "s5" };
  for (const [hair, skin] of Object.entries(muzzles)) {
    assert.equal(v2({ ...hidden, species: "cat", hair }).skin, skin, hair);
  }
  // A plant was a terracotta pot with a sprout, whatever else was picked.
  const plant = v2({ ...hidden, species: "plant", hairStyle: "none" });
  assert.deepEqual(
    [plant.skin, plant.build, plant.outfit, plant.mobility, plant.hairStyle],
    ["s3", "slim", "kerchief", "none", "sprout"],
  );
  assert.equal(v2({ species: "plant", hairStyle: "afro" }).hairStyle, "afro");
  // These hats cut the sprout off, and it would grow through them now.
  for (const headwear of ["beanie", "cap", "wrap"]) {
    const hatted = v2({ species: "plant", hairStyle: "none", headwear });
    assert.equal(hatted.hairStyle, "none", headwear);
  }
  // A person keeps every pick, and so does anybody in a save of today.
  assert.deepEqual(v2(hidden), { ...PLAIN_LOOK, ...hidden });
  const now = { ...PLAIN_LOOK, ...hidden, species: "plant" } as Look;
  assert.deepEqual(restore(tampered({ look: now }), T0, 5).look, now);
});

test("a schema 1 colour keeps its hue", () => {
  const v1 = (look: Record<string, unknown>): Look =>
    restore(tampered({ schema: 1, look }), T0, 5).look;
  // The old mint creature with ears: a green cat, not a blue one.
  const spatz = v1({ skin: 8, hair: 8, top: 5, legs: 11, ears: true });
  assert.equal(spatz.species, "cat");
  assert.equal(spatz.hair, "green");
  assert.equal(spatz.top, "orange");
  assert.equal(spatz.legs, "purple");
  // Grey legs stay grey (the white ramp shades into grey), not purple.
  const hasi = v1({ skin: 15, hair: 11, top: 6, legs: 2, hairStyle: "bob" });
  assert.equal(hasi.legs, "white");
  assert.equal(hasi.skin, "s5");
  assert.equal(hasi.hair, "purple");
  assert.equal(hasi.top, "yellow");
  assert.equal(v1({ skin: 14, hair: 6, top: 12, legs: 9 }).skin, "s3");
  assert.equal(v1({ skin: 13, hair: 5, top: 4, legs: 3 }).legs, "charcoal");
  assert.equal(v1({ skin: 13, hair: 5 }).hair, "ginger");
});

test("a schema 1 save with a broken look still keeps the pet", () => {
  const looks: unknown[] = [
    null,
    undefined,
    "schatz",
    [],
    7,
    {},
    {
      skin: 99,
      hair: -1,
      top: "red",
      legs: null,
      hairStyle: 3,
      glasses: "yes",
    },
    { skin: 1.5, hair: Number.NaN, hairStyle: "mullet", beard: true },
  ];
  for (const look of looks) {
    const m = restore(tampered({ schema: 1, look }), T0, 5);
    assert.equal(m.name, "BÄRLI", JSON.stringify(look));
    assert.deepEqual(m.stats, saved().stats);
    assert.deepEqual(cleanLook(m.look), m.look, JSON.stringify(look));
  }
  const bearded = restore(
    tampered({ schema: 1, look: { beard: true } }),
    T0,
    5,
  );
  assert.equal(bearded.look.facialHair, kept("facialHair", "beard"));
  assert.notEqual(bearded.look.facialHair, "none");
  const tufted = restore(
    tampered({ schema: 1, look: { hairStyle: "tuft" } }),
    T0,
    5,
  );
  assert.equal(tufted.look.hairStyle, kept("hairStyle", "crop"));
  const eared = restore(tampered({ schema: 1, look: { ears: true } }), T0, 5);
  assert.equal(eared.look.species, kept("species", "cat"));
});

test("a schema 1 save that is broken elsewhere gives a fresh device", () => {
  const bad: Record<string, unknown>[] = [
    { name: 7 },
    { stats: "lots" },
    { battery: null },
    { savedAt: "yesterday" },
  ];
  for (const patch of bad) {
    isFresh(restore(tampered({ schema: 1, look: V1_LOOK, ...patch }), T0, 5));
  }
});

test("garbage of any kind never throws and never half-restores", () => {
  const texts = [
    "\u0000",
    "undefined",
    "true",
    "[1,2,3]",
    '{"schema":3}',
    '{"schema":2}',
    '{"schema":1}',
    '{"schema":2,"look":{"__proto__":{"skin":"s1"}}}',
    '{"schema":1e400,"name":"X"}',
    '{"schema":-1,"name":"X"}',
    "{".repeat(500),
    serialize(saved(), T0).slice(0, -5),
  ];
  for (const text of texts) {
    isFresh(restore(text, T0, 5));
  }
  // A look made of the wrong things still yields a whole, valid look.
  const odd = { skin: {}, hair: ["black"], species: 1, toString: "x" };
  const m = restore(tampered({ look: odd }), T0, 5);
  assert.equal(m.name, "BÄRLI");
  assert.deepEqual(m.look, cleanLook({}));
  assert.notDeepEqual(m.look, DEFAULT_LOOK, "not the first starter's parts");
});

test("values a tampered save could carry are cleaned on the way in", () => {
  const m = restore(
    tampered({
      name: "mäx<script>alert(1)",
      stats: { fullness: 500, affection: -3, ego: 50 },
      battery: 900,
      plugged: "yes",
      takes: ["ok then", 7, "x".repeat(90), "", "a", "b", "c", "d"],
    }),
    T0,
    5,
  );
  assert.equal(m.name, cleanName("mäx<script>alert(1)"));
  assert.ok([...m.name].length <= 8);
  assert.deepEqual(m.stats, { fullness: 100, affection: 0, ego: 50 });
  assert.equal(m.battery, 100);
  assert.equal(m.plugged, false);
  assert.equal(m.takes.length, 5);
  assert.equal(m.takes[0], "OK THEN");
  assert.equal(m.takes[1], "X".repeat(40));
});

test("what the pet played lately survives a reload, cleaned", () => {
  const before = saved();
  before.recentGags = [PetState.Scroll, PetState.HotTake];
  before.dealt = { [PetState.HotTake]: 5, [PetState.JokeTell]: 2 };
  before.runs = { [PetState.Gift]: 4, [PetState.JokeNo]: 1 };
  before.slight = PetState.JokeNo;
  const m = restore(serialize(before, T0), T0, 5);
  assert.deepEqual(m.recentGags, before.recentGags);
  assert.deepEqual(m.dealt, before.dealt);
  assert.deepEqual(m.runs, before.runs);
  assert.equal(m.slight, PetState.JokeNo);

  const old = restore(
    tampered({ recentGags: undefined, dealt: undefined }),
    T0,
    5,
  );
  assert.equal(old.name, "BÄRLI", "a save from before the decks still loads");
  assert.deepEqual(old.recentGags, []);
  assert.deepEqual(old.dealt, {});
  assert.deepEqual(old.runs, {});
  assert.equal(old.slight, PetState.Idle);

  const gags = Array.from({ length: 9 }, () => PetState.Dance);
  const odd = restore(
    tampered({
      recentGags: ["NOPE", 3, PetState.Idle, ...gags],
      dealt: { NOPE: 1, [PetState.HotTake]: "7", [PetState.Feed]: 2 ** 40 + 3 },
      runs: {
        NOPE: 2,
        [PetState.Gift]: 3.7,
        [PetState.Chore]: -4,
        [PetState.Scroll]: 1e9,
      },
      slight: PetState.Gift,
    }),
    T0,
    5,
  );
  assert.equal(odd.recentGags.length, GAG_MEMORY);
  assert.ok(odd.recentGags.every((g) => g === PetState.Dance));
  assert.deepEqual(odd.dealt, { [PetState.Feed]: 3 });
  assert.deepEqual(odd.runs, {
    [PetState.Gift]: 3,
    [PetState.Chore]: 0,
    [PetState.Scroll]: RUNS_MAX,
  });
  assert.equal(odd.slight, PetState.Idle, "a rock is no slight");
});

test("time away costs what the same time awake would", () => {
  const text = serialize(saved(), T0);
  const m = restore(text, T0 + 100_000, 5);
  assert.equal(m.awayMs, 100_000);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6);
  near(m.stats.fullness, 80 - DECAY_PER_S.fullness * 100);
  near(m.stats.affection, 70 - DECAY_PER_S.affection * 100);
  near(m.stats.ego, 60 - DECAY_PER_S.ego * 100);
  assert.equal(m.battery, 42, "the device was off: the battery did not move");
});

test("a long absence empties the needs but never goes below zero", () => {
  const week = 7 * 24 * 3600 * 1000;
  const m = restore(serialize(saved(), T0), T0 + week, 5);
  assert.ok(week > AWAY_CAP_MS);
  assert.equal(m.awayMs, week, "the welcome back line shows the real time");
  assert.deepEqual(m.stats, { fullness: 0, affection: 0, ego: 0 });
});

test("a clock that went backwards costs nothing", () => {
  const m = restore(serialize(saved(), T0), T0 - 3600_000, 5);
  assert.equal(m.awayMs, 0);
  assert.deepEqual(m.stats, { fullness: 80, affection: 70, ego: 60 });
});

test("a pet that left stays gone across a reload, and does not decay", () => {
  const gone = saved();
  gone.left = true;
  const m = restore(serialize(gone, T0), T0 + 3600_000, 5);
  assert.equal(m.left, true);
  assert.deepEqual(m.stats, gone.stats);
  const env = { mic: 0, shaking: false, timeScale: 1 };
  for (let t = 0; t < 2500; t += TICK_MS) step(m, TICK_MS, [], env, []);
  assert.equal(m.state, PetState.Gone);
});

test("a restored pet greets the owner only after a real absence", () => {
  const env = { mic: 0, shaking: false, timeScale: 1 };
  const boot = (awayMs: number): PetModel => {
    const m = restore(serialize(saved(), T0), T0 + awayMs, 5);
    for (let t = 0; t < 2500; t += TICK_MS) step(m, TICK_MS, [], env, []);
    return m;
  };
  assert.equal(boot(5_000).state, PetState.Idle);
  const back = boot(3 * 3600_000);
  assert.equal(back.state, PetState.Return);
  assert.equal(back.stage.sub, "FOR 3 H");
});

test("an unnamed device saves and restores as unnamed", () => {
  const m = restore(serialize(createModel(3), T0), T0 + 3600_000, 5);
  assert.equal(m.name, "");
  assert.deepEqual(m.stats, START_STATS, "nobody home: nothing to decay");
});

test("cleanTakes keeps up to five drawable lines of 40", () => {
  assert.deepEqual(cleanTakes(""), []);
  assert.deepEqual(cleanTakes(" \n\n  \n"), []);
  assert.deepEqual(cleanTakes("soup is wet\r\n\n  beds need belts  \n"), [
    "SOUP IS WET",
    "BEDS NEED BELTS",
  ]);
  assert.deepEqual(cleanTakes("naïve_take #1 😀"), ["NAVETAKE 1"]);
  assert.deepEqual(cleanTakes("ÄÖÜ sind ok"), ["ÄÖÜ SIND OK"]);
  const long = cleanTakes("ab ".repeat(40));
  assert.equal(long.length, 1);
  assert.ok(long[0]!.length <= 40);
  assert.equal(long[0], long[0]!.trim());
  assert.deepEqual(cleanTakes("1\n2\n3\n4\n5\n6\n7"), [
    "1",
    "2",
    "3",
    "4",
    "5",
  ]);
});

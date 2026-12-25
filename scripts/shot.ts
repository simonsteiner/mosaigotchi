// Contact sheets of the pet's scenes, drawn by the engine alone (no
// browser): `npm run shot` for a spread of states, `npm run shot -- FEED
// VISIT` for chosen ones, `npm run shot -- LOOKS` for the example pets.
// Writes shots/<name>.ppm and, when ffmpeg is installed, a .png beside it.

import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { MENU, SCRIPTS } from "../src/engine/dialogue.ts";
import { createView, render } from "../src/engine/draw/scene.ts";
import { createFb } from "../src/engine/fb.ts";
import { EXAMPLES } from "../src/engine/looks.ts";
import { createModel } from "../src/engine/model.ts";
import { rgbOf } from "../src/engine/palette.ts";
import { adopt, enter, preview, step } from "../src/engine/petFsm.ts";
import { TICK_MS } from "../src/engine/tuning.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type HardwareInputEvent,
  type Look,
  type PetModel,
  type PetStateId,
  type SensorFrame,
} from "../src/engine/types.ts";

const CELL = 6; // 5 px lit, 1 px gap
const PAD = 8;
const TILE = SCREEN * CELL + PAD;
const PER_ROW = 6;
const ROWS_PER_SHEET = 4;

const S = PetState;
const ALL = Object.values(PetState) as PetStateId[];

/** How long to watch a state whose script holds until an input. */
const HOLD_MS: Partial<Record<PetStateId, number>> = {
  [S.Feed]: 3600,
  [S.Pat]: 3200,
  [S.Shake]: 3200,
  [S.SoupBlow]: 5200,
  [S.Gone]: 4000,
  [S.Dead]: 4200,
};

/** Exact moments to catch, for a state whose best frame is brief. */
const MARKS: Partial<Record<PetStateId, number[]>> = {
  [S.Hiccup]: [200, 1150, 1700, 2250, 3350, 6000],
};

const DEFAULT_STATES: PetStateId[] = [
  S.Boot,
  S.Adopt,
  S.Hello,
  S.Idle,
  S.Menu,
  S.Feed,
  S.Pat,
  S.Overthink,
  S.Hiccup,
  S.Chore,
  S.HotTake,
  S.Scroll,
  S.Deploy,
  S.Gift,
  S.JokeTell,
  S.JokeAsk,
  S.JokeNo,
  S.Shake,
  S.SoupIntro,
  S.SoupBlow,
  S.Visit,
  S.BatteryLow,
  S.Charged,
  S.Dead,
  S.SpaceSure,
  S.Leaving,
  S.Gone,
  S.Return,
];

function named(look: Look = EXAMPLES[0]!.look): PetModel {
  const m = createModel(7);
  const out: Effect[] = [];
  enter(m, S.Adopt, out);
  adopt(m, "SCHATZ", look, out);
  m.awayMs = 3 * 3600 * 1000;
  m.battery = 12;
  m.plugged = true;
  return m;
}

/** The inputs and sensor readings a state needs to show itself off. */
function drive(
  state: PetStateId,
  t: number,
): { inputs: HardwareInputEvent[]; env: SensorFrame } {
  const env: SensorFrame = { mic: 0, shaking: false, timeScale: 1 };
  const inputs: HardwareInputEvent[] = [];
  if (state === S.Shake) env.shaking = t < 2000;
  if (state === S.SoupBlow) env.mic = t > 900 ? 1 : 0;
  if (state === S.Pat && t < 2000) inputs.push({ type: "rub", x: 24, y: 8 });
  return { inputs, env };
}

/** PER_ROW frames of one state, spread over its length. */
function capture(state: PetStateId, look?: Look): Uint8Array[] {
  const frames: Uint8Array[] = [];
  const fb = createFb();
  const out: Effect[] = [];

  if (state === S.Menu) {
    for (let i = 0; i < PER_ROW; i++) {
      const m = named(look);
      enter(m, S.Menu, out);
      m.menu = i % MENU.length;
      render(fb, m, createView(), TICK_MS);
      frames.push(fb.slice());
    }
    return frames;
  }

  const m =
    state === S.Boot || state === S.Adopt ? createModel(7) : named(look);
  if (state === S.BatteryLow || state === S.Dead) m.plugged = false;
  if (state === S.Dead) m.battery = 0;
  enter(m, state, out);
  const view = createView();
  const total = SCRIPTS[state].ms || HOLD_MS[state] || 2400;
  const marks =
    MARKS[state] ?? [0.02, 0.2, 0.4, 0.6, 0.8, 0.97].map((f) => f * total);
  let t = 0;
  for (const mark of marks) {
    while (t < mark) {
      if (state === S.Adopt && t > total / 2)
        preview(m, "Mausi", EXAMPLES[1]!.look);
      const { inputs, env } = drive(state, t);
      step(m, TICK_MS, inputs, env, out);
      render(fb, m, view, TICK_MS);
      t += TICK_MS;
    }
    frames.push(fb.slice());
  }
  return frames;
}

/** One row per example look, across a few telling states. */
function captureLooks(): Uint8Array[][] {
  const states: PetStateId[] = [
    S.Idle,
    S.Hello,
    S.JokeNo,
    S.Dizzy,
    S.Scroll,
    S.JokeAsk,
  ];
  return EXAMPLES.map((ex) =>
    states.map((state) => capture(state, ex.look)[2] ?? createFb()),
  );
}

function writeSheet(name: string, rows: Uint8Array[][]): void {
  const cols = Math.max(...rows.map((r) => r.length));
  const w = cols * TILE + PAD;
  const h = rows.length * TILE + PAD;
  const rgb = new Uint8Array(w * h * 3).fill(46);
  rows.forEach((row, ry) => {
    row.forEach((frame, rx) => {
      const x0 = PAD + rx * TILE;
      const y0 = PAD + ry * TILE;
      for (let y = 0; y < SCREEN * CELL; y++) {
        for (let x = 0; x < SCREEN * CELL; x++) {
          const gap = x % CELL === CELL - 1 || y % CELL === CELL - 1;
          const idx =
            frame[Math.floor(y / CELL) * SCREEN + Math.floor(x / CELL)] ?? 0;
          const [r, g, b] = gap
            ? [0, 0, 0]
            : idx === 0
              ? [12, 12, 14]
              : rgbOf(idx);
          const o = ((y0 + y) * w + x0 + x) * 3;
          rgb[o] = r;
          rgb[o + 1] = g;
          rgb[o + 2] = b;
        }
      }
    });
  });
  mkdirSync("shots", { recursive: true });
  const ppm = `shots/${name}.ppm`;
  const header = Buffer.from(`P6\n${w} ${h}\n255\n`, "ascii");
  writeFileSync(ppm, Buffer.concat([header, Buffer.from(rgb.buffer)]));
  const png = `shots/${name}.png`;
  const done = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", ppm, png]);
  console.log(done.status === 0 ? png : ppm);
}

const args = process.argv.slice(2).map((a) => a.toUpperCase());
if (args.includes("LOOKS")) writeSheet("looks", captureLooks());
const wanted = args.filter((a) => a !== "LOOKS");
const unknown = wanted.filter((a) => !ALL.includes(a as PetStateId));
if (unknown.length > 0) {
  console.error(
    `Unknown state: ${unknown.join(", ")}. One of: ${ALL.join(", ")}`,
  );
  process.exit(1);
}
const states =
  wanted.length > 0
    ? (wanted as PetStateId[])
    : args.length > 0
      ? []
      : DEFAULT_STATES;
if (args.length === 0) writeSheet("looks", captureLooks());
for (let i = 0; i < states.length; i += ROWS_PER_SHEET) {
  const group = states.slice(i, i + ROWS_PER_SHEET);
  const name = `sheet-${String(i / ROWS_PER_SHEET + 1).padStart(2, "0")}`;
  console.log(
    `${name}: ${group.join(", ")} (one row each, time runs left to right)`,
  );
  writeSheet(
    name,
    group.map((s) => capture(s)),
  );
}

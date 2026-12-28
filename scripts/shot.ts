// Contact sheets of the pet's scenes, drawn by the engine alone (no
// browser): `npm run shot` for every state and the cast, `npm run shot --
// FEED VISIT` for chosen states, `npm run shot -- LOOKS` for the cast only.
// A screen is drawn at device size: 6 px a cell, 480 px across. A sheet is
// four screens wide and three high, so it can be read without zooming; a
// state fills one row, or two when it has a lot to show, and time runs left
// to right. The gift, the visit and the trick get that for each of their
// variants. Writes shots/<name>.png (a .ppm when ffmpeg is not installed).

import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { MENU, demoOf } from "../src/engine/activities/index.ts";
import { SCRIPTS } from "../src/engine/dialogue.ts";
import { createView, render } from "../src/engine/draw/scene.ts";
import { createFb } from "../src/engine/fb.ts";
import { EXAMPLES, type Example } from "../src/engine/looks.ts";
import { createModel } from "../src/engine/model.ts";
import { rgbOf } from "../src/engine/palette.ts";
import { adopt, enter, preview, step } from "../src/engine/petFsm.ts";
import { METERS_MS, TICK_MS } from "../src/engine/tuning.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type HardwareInputEvent,
  type PetModel,
  type PetStateId,
  type SensorFrame,
} from "../src/engine/types.ts";

const CELL = 6; // 5 px lit, 1 px gap
const PAD = 8;
const TILE = SCREEN * CELL + PAD;
const PER_ROW = 4;
const ROWS_PER_SHEET = 3;

const S = PetState;
const ALL = Object.values(PetState) as PetStateId[];

/**
 * How long to watch a state whose script holds until an input. A state of
 * an activity says that, its rows and its inputs in the activity's `demo`.
 */
const HOLD_MS: Partial<Record<PetStateId, number>> = {
  [S.Feed]: 5200,
  [S.Pat]: 3200,
  [S.Shake]: 3200,
  [S.Gone]: 4000,
  [S.Dead]: 4200,
};

/** States that get two rows: there is more to see than four frames hold. */
const TWO_ROWS: ReadonlySet<PetStateId> = new Set([
  S.Menu,
  S.Feed,
  S.Trick,
  S.Hiccup,
  S.Deploy,
  S.Scroll,
  S.JokeTell,
  S.Shake,
  S.Visit,
  S.Leaving,
]);

/**
 * States that get rows for their variants: each is a scene of its own.
 * Variants that open with the same cell share one (the rock has six rows
 * of lines), and only the first of them is drawn.
 */
const EACH_VARIANT: ReadonlySet<PetStateId> = new Set([
  S.Gift,
  S.Visit,
  S.Trick,
]);

/** The variants of `state` to draw; none for a state drawn once. */
function scenesOf(state: PetStateId): number[] {
  if (!EACH_VARIANT.has(state)) return [];
  const opens = (SCRIPTS[state].variants ?? []).map((row) => row[0]);
  return opens.flatMap((cell, v) => (opens.indexOf(cell) === v ? [v] : []));
}

/** When the idle pet's meters have gone: the bare screen. */
const IDLE_BARE_MS = METERS_MS + 400;

/** Exact moments to catch, for a state whose best frame is brief. */
const MARKS: Partial<Record<PetStateId, number[]>> = {
  // Fresh from a scene, bare once the meters have gone, then a need low.
  [S.Idle]: [300, IDLE_BARE_MS, IDLE_BARE_MS + 700, IDLE_BARE_MS + 1000],
  [S.Hiccup]: [200, 1150, 1250, 1700, 2250, 2350, 3400, 6000],
  // What it did, its line, then the hint to praise while its pulse is lit.
  [S.Chore]: [240, 2720, 4400, 7300],
  [S.Trick]: [100, 350, 600, 850, 1050, 1500, 3200, 5000],
  [S.Dead]: [100, 200, 1000, 2100],
};

function named(who: Example = EXAMPLES[0]!): PetModel {
  const m = createModel(7);
  const out: Effect[] = [];
  enter(m, S.Adopt, out);
  adopt(m, who.name, who.look, out);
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
  const at = (ms: number): boolean => t <= ms && ms < t + TICK_MS;
  if (state === S.Shake) env.shaking = t < 2000;
  if (state === S.Pat && t < 2000) inputs.push({ type: "rub", x: 40, y: 12 });
  if (state === S.Feed && (at(1500) || at(1900))) {
    inputs.push({ type: "tap", x: 40, y: 40 });
  }
  if (state === S.Style && at(1500)) inputs.push({ type: "tap", x: 40, y: 40 });
  const play = demoOf(state)?.play?.(t);
  if (play) {
    inputs.push(...(play.inputs ?? []));
    env.mic = play.mic ?? env.mic;
    env.shaking = play.shaking ?? env.shaking;
  }
  return { inputs, env };
}

/** Frames of one state, spread over its length: one row of them, or two. */
function capture(
  state: PetStateId,
  who?: Example,
  count?: number,
  variant?: number,
): Uint8Array[] {
  const frames: Uint8Array[] = [];
  const fb = createFb();
  const out: Effect[] = [];
  const long = TWO_ROWS.has(state) || demoOf(state)?.long === true;
  const n = count ?? (long ? PER_ROW * 2 : PER_ROW);

  if (state === S.Menu) {
    for (let i = 0; i < n; i++) {
      const m = named(who);
      enter(m, S.Menu, out);
      m.menu = i % MENU.length;
      render(fb, m, createView(), TICK_MS);
      frames.push(fb.slice());
    }
    return frames;
  }

  const m = state === S.Boot || state === S.Adopt ? createModel(7) : named(who);
  if (state === S.BatteryLow || state === S.Dead) m.plugged = false;
  if (state === S.Dead) m.battery = 0;
  if (state === S.Idle) {
    // A content pet on a full enough battery: nothing keeps its meters up.
    m.stats = { fullness: 64, affection: 64, ego: 88 };
    m.battery = 70;
  }
  enter(m, state, out);
  // The engine draws the variant; ask again until it is the one wanted.
  // A special for this run would stand in front of it: wait for a dealt row.
  while (variant !== undefined && (m.special >= 0 || m.variant !== variant)) {
    enter(m, state, out);
  }
  const view = createView();
  const hold = HOLD_MS[state] ?? demoOf(state)?.holdMs;
  const total = SCRIPTS[state].ms || hold || 2400;
  const marks =
    MARKS[state]?.slice(0, n) ??
    Array.from({ length: n }, (_, i) => (0.03 + (0.93 * i) / (n - 1)) * total);
  let t = 0;
  for (const mark of marks) {
    while (t < mark) {
      if (state === S.Adopt && t > total / 2)
        preview(m, EXAMPLES[1]!.name, EXAMPLES[1]!.look);
      if (state === S.Idle && t > IDLE_BARE_MS) m.stats.fullness = 22;
      const { inputs, env } = drive(state, t);
      step(m, TICK_MS, inputs, env, out);
      render(fb, m, view, TICK_MS);
      t += TICK_MS;
    }
    frames.push(fb.slice());
  }
  return frames;
}

/** One row per example look: idle, a sub line, a held prop, a choice. */
function captureLooks(): Uint8Array[][] {
  const states: [PetStateId, number][] = [
    // Fresh from a scene: the meters beside every look.
    [S.Idle, 0],
    [S.Dizzy, 3],
    [S.Chore, 2],
    [S.JokeAsk, 1],
  ];
  return EXAMPLES.map((ex) =>
    states.map(([state, i]) => capture(state, ex, 4)[i] ?? createFb()),
  );
}

function writeSheet(name: string, rows: Uint8Array[][]): void {
  const w = PER_ROW * TILE + PAD;
  const h = rows.length * TILE + PAD;
  const rgb = new Uint8Array(w * h * 3).fill(46);
  rows.forEach((row, ry) => {
    row.forEach((frame, rx) => {
      const x0 = PAD + rx * TILE;
      const y0 = PAD + ry * TILE;
      for (let y = 0; y < SCREEN * CELL; y++) {
        for (let x = 0; x < SCREEN * CELL; x++) {
          const dx = x % CELL;
          const dy = y % CELL;
          const o = ((y0 + y) * w + x0 + x) * 3;
          if (dx === CELL - 1 || dy === CELL - 1) {
            rgb[o] = rgb[o + 1] = rgb[o + 2] = 0;
            continue;
          }
          const idx =
            frame[Math.floor(y / CELL) * SCREEN + Math.floor(x / CELL)] ?? 0;
          const [r, g, b] = idx === 0 ? [9, 9, 12] : rgbOf(idx);
          // A lit dot has soft corners, as on the device.
          const corner = (dx === 0 || dx === 4) && (dy === 0 || dy === 4);
          const k = corner ? 0.3 : 1;
          rgb[o] = r * k;
          rgb[o + 1] = g * k;
          rgb[o + 2] = b * k;
        }
      }
    });
  });
  const ppm = `shots/${name}.ppm`;
  const header = Buffer.from(`P6\n${w} ${h}\n255\n`, "ascii");
  writeFileSync(ppm, Buffer.concat([header, Buffer.from(rgb.buffer)]));
  const png = `shots/${name}.png`;
  const done = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", ppm, png]);
  if (done.status === 0) unlinkSync(ppm);
  console.log(done.status === 0 ? png : ppm);
}

/** Cuts rows into sheets and writes them as <prefix>-01, -02 and so on. */
function writeSheets(
  prefix: string,
  rows: { label: string; frames: Uint8Array[] }[],
): void {
  for (let i = 0; i < rows.length; i += ROWS_PER_SHEET) {
    const group = rows.slice(i, i + ROWS_PER_SHEET);
    const no = String(i / ROWS_PER_SHEET + 1).padStart(2, "0");
    console.log(`${prefix}-${no}: ${group.map((r) => r.label).join(" | ")}`);
    writeSheet(
      `${prefix}-${no}`,
      group.map((r) => r.frames),
    );
  }
}

const args = process.argv.slice(2).map((a) => a.toUpperCase());
const wanted = args.filter((a) => a !== "LOOKS");
const unknown = wanted.filter((a) => !ALL.includes(a as PetStateId));
if (unknown.length > 0) {
  console.error(
    `Unknown state: ${unknown.join(", ")}. One of: ${ALL.join(", ")}`,
  );
  process.exit(1);
}
mkdirSync("shots", { recursive: true });
if (args.length === 0) {
  // A full run replaces every sheet, so none of an older layout lingers.
  for (const f of readdirSync("shots")) {
    if (/^(sheet|cast|looks)(-\d+)?\.(png|ppm)$/.test(f))
      unlinkSync(`shots/${f}`);
  }
}
if (args.length === 0 || args.includes("LOOKS")) {
  writeSheets(
    "cast",
    captureLooks().map((frames, i) => ({
      label: EXAMPLES[i]?.name ?? "",
      frames,
    })),
  );
}
const states =
  wanted.length > 0 ? (wanted as PetStateId[]) : args.length > 0 ? [] : ALL;
const rows: { label: string; frames: Uint8Array[] }[] = [];
for (const state of states) {
  const scenes = scenesOf(state);
  for (const v of scenes.length > 0 ? scenes : [undefined]) {
    const frames = capture(state, undefined, undefined, v);
    const label = v === undefined ? state : `${state} ${v + 1}`;
    for (let i = 0; i < frames.length; i += PER_ROW) {
      rows.push({ label, frames: frames.slice(i, i + PER_ROW) });
    }
  }
}
writeSheets("sheet", rows);

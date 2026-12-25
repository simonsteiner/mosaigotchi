// The small moving bits: hearts, sparkles, sweat, steam, confetti. A fixed
// pool, so the device never allocates while drawing, and its own tiny random
// generator, so effects never disturb the pet's seed (and its tests).

import { blit, pset, textSmall, type FrameBuffer } from "./fb.ts";
import { C } from "./palette.ts";
import { PROPS } from "./props.ts";
import type { ColorIndex, FxId } from "./types.ts";

const POOL = 48;

const K = { Dot: 0, Heart: 1, Spark: 2, Zed: 3 } as const;
type Kind = (typeof K)[keyof typeof K];

export interface Particle {
  kind: Kind;
  x: number;
  y: number;
  /** Pixels per second. */
  vx: number;
  vy: number;
  /** Downward pull, pixels per second squared. */
  g: number;
  /** Sideways sway in pixels, for steam. */
  wobble: number;
  /** Milliseconds left; zero or less means the slot is free. */
  life: number;
  max: number;
  c: ColorIndex;
}

export interface Particles {
  list: Particle[];
  /** State of the effect-only random generator. */
  seed: number;
  /** Milliseconds since the last emission. */
  acc: number;
  /** The effect emitted last tick, to notice a new one starting. */
  fx: FxId;
}

export function createParticles(): Particles {
  const list: Particle[] = [];
  for (let i = 0; i < POOL; i++) {
    list.push({
      kind: K.Dot,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      g: 0,
      wobble: 0,
      life: 0,
      max: 1,
      c: 1,
    });
  }
  return { list, seed: 0x2545f491, acc: 0, fx: "none" };
}

export function clearParticles(p: Particles): void {
  for (const q of p.list) q.life = 0;
  p.acc = 0;
  p.fx = "none";
}

/** A float in [0, 1) from the pool's own generator (a 32 bit LCG). */
function rnd(p: Particles): number {
  p.seed = (Math.imul(p.seed, 1664525) + 1013904223) >>> 0;
  return p.seed / 4294967296;
}

/** A float in [-r, r). */
function spread(p: Particles, r: number): number {
  return (rnd(p) * 2 - 1) * r;
}

function spawn(p: Particles, init: Partial<Particle>): void {
  const q = p.list.find((it) => it.life <= 0);
  if (!q) return;
  q.kind = K.Dot;
  q.vx = 0;
  q.vy = 0;
  q.g = 0;
  q.wobble = 0;
  q.c = 1;
  Object.assign(q, init);
  q.max = q.life;
}

const CONFETTI: readonly ColorIndex[] = [
  C.Red,
  C.Orange,
  C.Yellow,
  C.Green,
  C.Mint,
  C.Sky,
  C.Violet,
  C.Pink,
];

/** How often each effect emits, in ms. */
const PERIOD: Readonly<Record<FxId, number>> = {
  none: 0,
  stars: 0,
  hearts: 350,
  sparkle: 170,
  sweat: 300,
  zzz: 900,
  steam: 200,
  confetti: 600,
  notes: 380,
};

function emitOne(p: Particles, fx: FxId, ox: number, oy: number): void {
  switch (fx) {
    case "notes":
      spawn(p, {
        kind: K.Spark,
        x: ox + spread(p, 16),
        y: oy + spread(p, 5),
        vy: -7,
        vx: spread(p, 3),
        life: 1100,
        c: rnd(p) < 0.5 ? C.Sky : C.Violet,
      });
      break;
    case "hearts":
      spawn(p, {
        kind: K.Heart,
        x: ox + spread(p, 11),
        y: oy - 2 + spread(p, 3),
        vy: -9,
        vx: spread(p, 2),
        life: 1400,
        c: rnd(p) < 0.5 ? C.Red : C.Pink,
      });
      break;
    case "sparkle":
      spawn(p, {
        kind: K.Spark,
        x: ox + spread(p, 14),
        y: oy + spread(p, 11),
        life: 420,
        c: rnd(p) < 0.5 ? C.Yellow : C.White,
      });
      break;
    case "sweat":
      spawn(p, {
        x: ox + (rnd(p) < 0.5 ? -10 : 10),
        y: oy - 5 + spread(p, 2),
        vy: 11,
        life: 650,
        c: C.Sky,
      });
      break;
    case "zzz":
      spawn(p, {
        kind: K.Zed,
        x: ox + 8,
        y: oy - 9,
        vx: 3,
        vy: -4,
        life: 1900,
        c: C.Sky,
      });
      break;
    case "steam":
      spawn(p, {
        x: ox + spread(p, 4),
        y: oy,
        vy: -8,
        wobble: 1.2,
        life: 950,
        c: rnd(p) < 0.5 ? C.Grey : C.White,
      });
      break;
    case "confetti": {
      const bx = 8 + rnd(p) * 32;
      const by = 6 + rnd(p) * 16;
      for (let i = 0; i < 10; i++) {
        const a = rnd(p) * Math.PI * 2;
        const v = 8 + rnd(p) * 14;
        spawn(p, {
          x: bx,
          y: by,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 6,
          g: 26,
          life: 700 + rnd(p) * 400,
          c: CONFETTI[Math.floor(rnd(p) * CONFETTI.length)] ?? C.Yellow,
        });
      }
      break;
    }
    default:
      break;
  }
}

/** Emits `fx` around (ox, oy) for as long as it is called every tick. */
export function emitFx(
  p: Particles,
  fx: FxId,
  dtMs: number,
  ox: number,
  oy: number,
): void {
  const period = PERIOD[fx];
  if (p.fx !== fx) {
    // A full period banked, so a new effect shows on its first tick.
    p.fx = fx;
    p.acc = period;
  }
  if (period <= 0) return;
  p.acc += dtMs;
  while (p.acc >= period) {
    p.acc -= period;
    emitOne(p, fx, ox, oy);
  }
}

export function stepParticles(p: Particles, dtMs: number): void {
  const s = dtMs / 1000;
  for (const q of p.list) {
    if (q.life <= 0) continue;
    q.life -= dtMs;
    q.vy += q.g * s;
    q.x += q.vx * s;
    q.y += q.vy * s;
  }
}

export function drawParticles(fb: FrameBuffer, p: Particles): void {
  for (const q of p.list) {
    if (q.life <= 0) continue;
    const age = q.max - q.life;
    const x = Math.round(q.x + Math.sin(age / 160) * q.wobble);
    const y = Math.round(q.y);
    if (q.kind === K.Heart) {
      blit(fb, PROPS.heartSmall, x - 1, y - 1, { tint: q.c });
    } else if (q.kind === K.Zed) {
      textSmall(fb, "Z", x, y, q.c);
    } else if (q.kind === K.Spark) {
      pset(fb, x, y, q.c);
      // The arms flash on and off: that is the twinkle.
      if (Math.floor(age / 105) % 2 === 1) {
        pset(fb, x - 1, y, q.c);
        pset(fb, x + 1, y, q.c);
        pset(fb, x, y - 1, q.c);
        pset(fb, x, y + 1, q.c);
      }
    } else {
      pset(fb, x, y, q.c);
    }
  }
}

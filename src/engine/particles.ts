// The small moving bits: hearts, twinkles, sweat, steam, confetti, notes.
// A fixed pool, so the device never allocates while drawing, and its own
// tiny random generator, so effects never disturb the pet's seed (and its
// tests). Effects are sparse on purpose and stay out of the caption's band:
// hearts rise in one thin stream beside the head, never in a ring round it.

import { EMOTES } from "./emotes.ts";
import { blit, rect, type FrameBuffer } from "./fb.ts";
import { C } from "./palette.ts";
import { PROPS } from "./props.ts";
import type { ColorIndex, FxId } from "./types.ts";

const POOL = 48;

const K = {
  Dot: 0,
  Heart: 1,
  Spark: 2,
  Zed: 3,
  Note: 4,
  Sweat: 5,
  Steam: 6,
} as const;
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
  C.Blue,
  C.Violet,
  C.Pink,
];

const NOTES: readonly ColorIndex[] = [C.Sky, C.Lilac, C.Pink, C.Mint];

/** No effect starts above this row: a caption of two lines ends there. */
const CEILING = 17;

/** How often each effect emits, in ms. */
const PERIOD: Readonly<Record<FxId, number>> = {
  none: 0,
  stars: 0,
  hearts: 700,
  sparkle: 210,
  sweat: 380,
  zzz: 900,
  steam: 260,
  confetti: 600,
  notes: 420,
};

function emitOne(p: Particles, fx: FxId, ox: number, oy: number): void {
  switch (fx) {
    case "notes": {
      const side = rnd(p) < 0.5 ? -1 : 1;
      spawn(p, {
        kind: K.Note,
        x: ox + side * (27 + rnd(p) * 6),
        y: oy + 12 + spread(p, 8),
        vy: -13,
        wobble: 2,
        life: 1300,
        c: NOTES[Math.floor(rnd(p) * NOTES.length)] ?? C.Sky,
      });
      break;
    }
    case "hearts":
      // One stream up the side of the head.
      spawn(p, {
        kind: K.Heart,
        x: ox + 26,
        y: oy + 6,
        vy: -15,
        wobble: 2,
        life: 1400,
        c: C.Pink,
      });
      break;
    case "sparkle":
      spawn(p, {
        kind: K.Spark,
        x: ox + spread(p, 34),
        y: Math.max(CEILING + 4, oy + spread(p, 24)),
        life: 480,
        c: rnd(p) < 0.5 ? C.Yellow : C.White,
      });
      break;
    case "sweat":
      spawn(p, {
        kind: K.Sweat,
        x: ox + (rnd(p) < 0.5 ? -24 : 20),
        y: oy - 12 + spread(p, 2),
        vy: 16,
        life: 700,
        c: C.Sky,
      });
      break;
    case "zzz":
      spawn(p, {
        kind: K.Zed,
        x: ox + 20,
        y: oy - 6,
        vx: 4,
        vy: -6,
        life: 1800,
        c: C.Sky,
      });
      break;
    case "steam":
      spawn(p, {
        kind: K.Steam,
        x: ox + spread(p, 5),
        y: oy,
        vy: -11,
        wobble: 1,
        life: 1000,
        c: C.Silver,
      });
      break;
    case "confetti": {
      const bx = 13 + rnd(p) * 54;
      const by = 24 + rnd(p) * 22;
      for (let i = 0; i < 12; i++) {
        const a = rnd(p) * Math.PI * 2;
        const v = 14 + rnd(p) * 26;
        spawn(p, {
          x: bx,
          y: by,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 12,
          g: 46,
          life: 700 + rnd(p) * 500,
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

/** Rows each kind is drawn above its own position. */
const RISE: readonly number[] = [0, 4, 3, 0, 5, 0, 8];

/**
 * Draws the particles. Nothing is drawn that would reach above row
 * `top`: the rows of this frame's caption band.
 */
export function drawParticles(
  fb: FrameBuffer,
  p: Particles,
  top: number = 0,
): void {
  for (const q of p.list) {
    if (q.life <= 0) continue;
    const age = q.max - q.life;
    const old = q.life < q.max / 3;
    const x = Math.round(q.x + Math.sin(age / 160) * q.wobble);
    const y = Math.round(q.y);
    if (y - (RISE[q.kind] ?? 0) < top) continue;
    if (q.kind === K.Dot) {
      // Confetti: a slip of paper that turns as it falls.
      const flat = Math.floor(age / 120) % 2 === 0;
      rect(fb, x, y, flat ? 3 : 2, flat ? 2 : 3, q.c);
      continue;
    }
    if (q.kind === K.Heart) {
      // Starts small, swells, and is gone.
      if (age < 500) blit(fb, PROPS.heartSmall, x - 2, y - 2);
      else blit(fb, PROPS.heart, x - 4, y - 4);
    } else if (q.kind === K.Zed) {
      const s = age < 700 ? EMOTES.zedSmall : EMOTES.zed;
      blit(fb, s, x, y, { tint: q.c });
    } else if (q.kind === K.Note) {
      blit(fb, EMOTES.note, x - 3, y - 5, { tint: q.c });
    } else if (q.kind === K.Sweat) {
      blit(fb, EMOTES.sweat, x, y);
    } else if (q.kind === K.Steam) {
      blit(fb, EMOTES.steam, x - 2, y - 8, { tint: old ? C.Grey : q.c });
    } else {
      // A twinkle: big for the middle of its life, small at both ends.
      const big = age > 120 && !old;
      const s = big ? EMOTES.spark : EMOTES.sparkSmall;
      blit(fb, s, x - (big ? 3 : 1), y - (big ? 3 : 1), { tint: q.c });
    }
  }
}

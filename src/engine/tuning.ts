// The numbers that pace the simulation, in one place. Rates are per second
// of scaled time (the lab's 1x, 10x, 60x multiplies them).

import type { ColorId } from "./palette.ts";
import { PetState, type PetModel, type PetStateId } from "./types.ts";

/** The engine ticks, and the screen refreshes, 24 times a second. */
export const TICK_MS = 1000 / 24;

/** Points a stat loses per second. A full stat lasts 10 to 20 minutes. */
export const DECAY_PER_S = { fullness: 0.16, affection: 0.11, ego: 0.085 };

/** Stats of a freshly adopted pet. */
export const START_STATS = { fullness: 70, affection: 60, ego: 50 };

/** What a device fresh out of the box holds, in percent. */
export const START_BATTERY = 80;
/** Percent per second: about 50 minutes on battery, 3 to recharge. */
export const BATTERY_DRAIN_PER_S = 0.033;
export const BATTERY_CHARGE_PER_S = 0.55;
export const BATTERY_LOW = 20;
/** How long the pet is idle on a low battery before it begs (again). */
export const BATTERY_NAG_PAUSE_MS = 3000;

/** A gag comes after MIN ms of idling, plus up to SPREAD more. */
export const GAG_MIN_MS = 9000;
export const GAG_SPREAD_MS = 12000;
/**
 * The pet settles when left alone: every gag nobody answers with a touch
 * adds STEP times that wait, up to MAX gags (9 to 21 s at first, 54 to
 * 126 s in the end). A touch or a shake makes it lively again.
 */
export const GAG_SLOW_STEP = 0.5;
export const GAG_SLOW_MAX = 10;
/** A gag does not come back while it is one of the last this many. */
export const GAG_MEMORY = 5;
/**
 * The owner is around at this many gags since the last touch, at most.
 * Only then does a run count or a slight register: a mug nobody saw is
 * not the second mug, and not a mug ignored.
 */
export const AROUND_UNTOUCHED = 1;
/** Where a state stops counting its runs. */
export const RUNS_MAX = 9999;

/** Below this a stat sets the idle mood line. */
export const MOOD_LOW = 30;
export const MOOD_HIGH = 70;
/** Above this much affection the pet brings gifts. */
export const GIFT_AFFECTION = 80;

export const MENU_TIMEOUT_MS = 7000;
/** A tap this close to the left or right edge browses the menu. */
export const MENU_EDGE = 15;
/** A choice nobody answers takes its safe button after this long. */
export const CHOICE_TIMEOUT_MS = 20000;
/** Rows from here down belong to the two choice buttons (draw/hud.ts). */
export const CHOICE_Y = 64;
/**
 * How long a reaction card stands: the one word that fills the screen
 * between an answer and the scene it causes.
 */
export const REACTION_MS = 700;
/**
 * How long the idle screen shows its meters after the pet comes back from
 * a scene, and after the cable or the lab moves one. After that it is bare
 * until a need runs low. Real time, like a scene's clock: at the lab's
 * faster clocks the next gag comes sooner than this, so the screen is
 * hardly ever bare there.
 */
export const METERS_MS = 4000;
/** A card builds: it gets its next line this long after the last. */
export const CARD_LINE_MS = 400;
/**
 * The one time everything that blinks keeps: a cycle of PULSE_MS, lit for
 * the first PULSE_ON_MS of it. A sub that asks for a touch, the low meter,
 * the battery icon, the breath gusts and the adoption cursor.
 */
export const PULSE_MS = 600;
export const PULSE_ON_MS = 400;

/** A shake counts once the sensor has read true for this long. */
export const SHAKE_START_MS = 350;
export const SHAKE_STOP_MS = 500;
export const SHAKE_MAX_MS = 6000;

/** Microphone level (0 to 1) that counts as blowing. */
export const MIC_BLOW = 0.22;

/** A snack starts its flight at SNACK_START_Y and is eaten at SNACK_MOUTH_Y. */
export const SNACK_START_Y = 1;
export const SNACK_MOUTH_Y = 40;
export const SNACK_SPEED = 0.06; // rows per ms
export const SNACK_FULLNESS = 22;

/** A pat ends this long after the last rub. */
export const PAT_END_MS = 900;

/** Offline decay stops counting after this long away. */
export const AWAY_CAP_MS = 12 * 3600 * 1000;
/** Shorter absences get no welcome back line. */
export const AWAY_GREET_MS = 60 * 1000;

/** The wardrobe the STYLE menu item cycles the top's colour through. */
export const OUTFITS: readonly ColorId[] = [
  "mint",
  "red",
  "yellow",
  "blue",
  "purple",
  "orange",
  "pink",
  "green",
  "white",
  "charcoal",
];

const thriving = (m: PetModel): boolean =>
  m.stats.fullness > 60 && m.stats.affection > 60 && m.stats.ego > 60;

export interface Gag {
  readonly state: PetStateId;
  readonly weight: (m: PetModel) => number;
}

/**
 * What the pet may start on its own, and how likely each is. The entry
 * state of an activity stands where that activity's gag is in the pool
 * (its weight is in its folder); GAGS in activities/index.ts is the pool.
 */
export const CORE_GAGS: readonly (Gag | PetStateId)[] = [
  {
    // A slight the pet has not brought up yet is worth overthinking soon.
    state: PetState.Overthink,
    weight: (m) =>
      m.slight !== PetState.Idle ? 4 : m.stats.ego < 50 ? 2 : 1.2,
  },
  { state: PetState.Hiccup, weight: () => 1 },
  { state: PetState.Chore, weight: () => 1.5 },
  { state: PetState.HotTake, weight: () => 1.5 },
  { state: PetState.Scroll, weight: () => 1 },
  { state: PetState.Deploy, weight: () => 1 },
  {
    state: PetState.Gift,
    weight: (m) => (m.stats.affection > GIFT_AFFECTION ? 4 : 0),
  },
  { state: PetState.JokeTell, weight: () => 1 },
  PetState.SoupIntro,
  { state: PetState.Visit, weight: () => 0.6 },
  { state: PetState.Adore, weight: (m) => (m.stats.affection > 60 ? 2 : 0.3) },
  { state: PetState.Dance, weight: (m) => (m.stats.ego > 50 ? 1.5 : 0.5) },
  { state: PetState.Trick, weight: (m) => (thriving(m) ? 2.5 : 0) },
  { state: PetState.Flirt, weight: () => 1 },
  { state: PetState.PatAsk, weight: (m) => (m.stats.affection < 50 ? 2 : 0.7) },
];

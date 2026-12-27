// The finite state machine. step() advances the pet by one tick from the
// inputs and sensor readings of that tick, and appends what the hardware
// should do (speak, beep, buzz, save) to `out`. No clock, no storage and no
// browser in here: the same function runs in the tests and on the device.

import { doing } from "./activities/activity.ts";
import { GAGS, activityOf, isCalm } from "./activities/index.ts";
import { SCRIPTS } from "./dialogue.ts";
import { EXAMPLES, PLAIN_LOOK, cleanLook, cleanName } from "./looks.ts";
import {
  addStats,
  defaultStage,
  fill,
  moodLine,
  news,
  setCaption,
  variantRows,
} from "./model.ts";
import { onInput, update } from "./modes.ts";
import { propId } from "./props.ts";
import { rand, randInt } from "./rng.ts";
import * as T from "./tuning.ts";
import {
  PetState,
  type Effect,
  type HardwareInputEvent,
  type Look,
  type PetModel,
  type PetStateId,
  type Script,
  type SensorFrame,
} from "./types.ts";
import { DEFAULT_VOICE, cleanVoice, type PetVoice } from "./voices.ts";

const S = PetState;

/** States the needs do not decay in: nobody is home, or the screen is off. */
const NO_DECAY: ReadonlySet<PetStateId> = new Set([
  S.Boot,
  S.Adopt,
  S.Dead,
  S.Leaving,
  S.Gone,
]);

/**
 * States of the core that a shake does not interrupt. DIZZY is one of
 * them: a shake that outlasts SHAKE_MAX_MS would otherwise restart SHAKE
 * on the very next tick and the dizzy scene would never play.
 */
const NO_SHAKE: ReadonlySet<PetStateId> = new Set([
  S.Boot,
  S.Adopt,
  S.Dead,
  S.Leaving,
  S.Gone,
  S.Shake,
  S.Dizzy,
  S.SpaceAsk,
  S.SpaceSure,
  S.JokeAsk,
]);

/** True in a state a shake can start in: an activity names its calm ones. */
export function takesShake(state: PetStateId): boolean {
  return !NO_SHAKE.has(state) && !isCalm(state);
}

/** How long a line said on beat `i` has until the next one or the end. */
export function roomOf(script: Script, i: number): number {
  const at = script.beats[i]?.at ?? 0;
  const next = script.beats.slice(i + 1).find((b) => b.say);
  return Math.max(0, (next?.at ?? script.ms) - at);
}

/** The visitor speaks with its own voice. */
function voiceOf(m: PetModel): PetVoice {
  const visitor = m.stage.who === 1 ? EXAMPLES[m.visitor] : undefined;
  return visitor?.voice ?? m.voice;
}

/** Applies every beat whose time has come. */
export function fireBeats(m: PetModel, out: Effect[]): void {
  const script = SCRIPTS[m.state];
  for (;;) {
    const b = script.beats[m.beat];
    if (!b || b.at > m.stateMs) return;
    const room = roomOf(script, m.beat);
    m.beat++;
    const st = m.stage;
    if (b.caption !== undefined) setCaption(m, b.caption);
    if (b.sub !== undefined) {
      st.sub = fill(b.sub, m);
      st.pulse = b.pulse === true;
    }
    if (b.big !== undefined) {
      st.big = fill(b.big, m);
      st.bigAt = m.stateMs;
    }
    if (b.face) st.face = b.face;
    if (b.pose) st.pose = b.pose;
    // A prop may be a slot of the variant row: the gift names its own.
    if (b.prop) st.prop = propId(fill(b.prop, m));
    if (b.fx) st.fx = b.fx;
    if (b.extra) st.extra = b.extra;
    if (b.tone !== undefined) st.tone = b.tone;
    if (b.who !== undefined) st.who = b.who;
    if (b.zoom !== undefined) st.zoom = b.zoom;
    if (b.stats) addStats(m, b.stats);
    if (b.say) {
      const text = fill(b.say, m);
      const pitch = b.pitch ?? 1;
      out.push({ kind: "say", text, voice: voiceOf(m), pitch, room });
    }
    if (b.sfx) out.push({ kind: "sfx", id: b.sfx });
    if (b.tune) out.push({ kind: "tune", id: b.tune });
    if (b.buzz) out.push({ kind: "buzz", pattern: b.buzz });
  }
}

function scheduleGag(m: PetModel): void {
  m.idleMs = 0;
  m.nextGagMs = T.GAG_MIN_MS + rand(m) * T.GAG_SPREAD_MS;
}

/** Moves to a state: resets the stage, picks a variant, fires beat zero. */
export function enter(m: PetModel, state: PetStateId, out: Effect[]): void {
  m.state = state;
  m.stateMs = 0;
  m.beat = 0;
  m.timer = 0;
  m.stage = defaultStage();
  m.flip = false;
  m.scratch.fill(0);
  const rows = variantRows(m, state);
  m.variant = rows.length > 0 ? randInt(m, rows.length) : 0;
  const choice = SCRIPTS[state].choice;
  m.cursor = choice && choice.safe === "no" ? 1 : 0;
  switch (state) {
    case S.Idle:
      setCaption(m, moodLine(m));
      scheduleGag(m);
      out.push({ kind: "save" });
      break;
    case S.Feed:
      m.snacks = [T.SNACK_START_Y, -1, -1];
      break;
    case S.Visit: {
      // Somebody who neither dresses nor sounds like the pet.
      const first = randInt(m, EXAMPLES.length);
      const order = EXAMPLES.map((_, i) => (first + i) % EXAMPLES.length);
      const apart = order.find((i) => {
        const ex = EXAMPLES[i]!;
        return ex.look.top !== m.look.top && ex.voice.tone !== m.voice.tone;
      });
      m.visitor = apart ?? first;
      break;
    }
    case S.Style: {
      // The next outfit in the wardrobe, wrapping around.
      const at = T.OUTFITS.indexOf(m.look.top);
      m.look.top = T.OUTFITS[(at + 1) % T.OUTFITS.length] ?? m.look.top;
      out.push({ kind: "save" });
      break;
    }
    case S.Gone:
      m.left = true;
      out.push({ kind: "save" });
      break;
    case S.Adopt:
      m.name = "";
      m.left = false;
      m.stats = { ...T.START_STATS };
      // The battery does not drain with nobody home (NO_DRAIN), so a pet
      // never moves in on a flat one: not after a pet left and ran it
      // down, and not from a save of the version that drained it here.
      m.battery = Math.max(m.battery, T.START_BATTERY);
      out.push({ kind: "save" });
      break;
    default:
      break;
  }
  activityOf(state)?.enter?.(m, out);
  fireBeats(m, out);
}

/**
 * A look every part of which can be drawn, whoever calls: an id that names
 * no option falls to off or plain, a thing that is no look at all to the
 * plain one.
 */
function drawable(look: Look): Look {
  return cleanLook(look) ?? { ...PLAIN_LOOK };
}

/** Shows a name and look on the adoption screen without committing them. */
export function preview(m: PetModel, rawName: string, look: Look): void {
  if (m.state !== S.Adopt) return;
  m.name = cleanName(rawName);
  m.look = drawable(look);
}

/** Names the pet and moves it in. False when the name has no usable letter. */
export function adopt(
  m: PetModel,
  rawName: string,
  look: Look,
  out: Effect[],
  voice: PetVoice = DEFAULT_VOICE,
): boolean {
  const name = cleanName(rawName);
  if (!name) return false;
  m.name = name;
  m.look = drawable(look);
  m.voice = cleanVoice(voice);
  m.stats = { ...T.START_STATS };
  m.left = false;
  // The adoption screen has raised the battery already; a pet that moves
  // in before it is up (the creator shows during the boot card) has not
  // been through it.
  m.battery = Math.max(m.battery, T.START_BATTERY);
  enter(m, S.Hello, out);
  out.push({ kind: "save" });
  return true;
}

/** Answers the choice on screen: 0 is the left button. */
export function choose(m: PetModel, pick: 0 | 1, out: Effect[]): void {
  const c = SCRIPTS[m.state].choice;
  if (!c) return;
  out.push({ kind: "sfx", id: "select" });
  enter(m, pick === 0 ? c.onYes : c.onNo, out);
}

function pickGag(m: PetModel): PetStateId {
  const pool = GAGS.filter((g) => g.state !== m.lastGag);
  let total = 0;
  for (const g of pool) total += g.weight(m);
  let roll = rand(m) * total;
  for (const g of pool) {
    roll -= g.weight(m);
    if (roll < 0) return g.state;
  }
  return S.HotTake;
}

/** States the battery does not drain in: nobody lives here yet. */
const NO_DRAIN: ReadonlySet<PetStateId> = new Set([S.Boot, S.Adopt]);

function battery(m: PetModel, scaledMs: number): void {
  if (!m.plugged && NO_DRAIN.has(m.state)) return;
  const rate = m.plugged ? T.BATTERY_CHARGE_PER_S : -T.BATTERY_DRAIN_PER_S;
  m.battery = Math.min(100, Math.max(0, m.battery + (rate * scaledMs) / 1000));
}

function decay(m: PetModel, scaledMs: number): void {
  const s = scaledMs / 1000;
  addStats(m, {
    fullness: -T.DECAY_PER_S.fullness * s,
    affection: -T.DECAY_PER_S.affection * s,
    ego: -T.DECAY_PER_S.ego * s,
  });
}

function afterBoot(m: PetModel): PetStateId {
  if (m.left) return S.Gone;
  if (!m.name) return S.Adopt;
  return m.awayMs >= T.AWAY_GREET_MS ? S.Return : S.Idle;
}

function idle(m: PetModel, scaledMs: number, out: Effect[]): void {
  setCaption(m, moodLine(m));
  // It begs once it has been idle for a moment: a pet that was just
  // patted or fed on a low battery does not sound the alarm at every touch.
  // No gag starts on a low battery. Its clock runs in scaled time, so at
  // the lab's faster speeds one would always be due before the pause,
  // which is real time, and the pet would never beg at all.
  if (m.battery < T.BATTERY_LOW && !m.plugged) {
    if (m.stateMs >= T.BATTERY_NAG_PAUSE_MS) enter(m, S.BatteryLow, out);
    return;
  }
  m.idleMs += scaledMs;
  if (m.idleMs >= m.nextGagMs) {
    const gag = pickGag(m);
    m.lastGag = gag;
    enter(m, gag, out);
  }
}

/**
 * True once the sensor has read a shake for long enough to count. A scene
 * that takes no shake does not count towards one either: what was shaken
 * at a question must not land on the scene that follows it.
 */
function shaken(m: PetModel, dtMs: number, env: SensorFrame): boolean {
  const counts = env.shaking && takesShake(m.state);
  m.shakeMs = counts ? m.shakeMs + dtMs : 0;
  return doing(m, "shake", [], env);
}

/** One tick. `dtMs` is real time; decay and the scheduler use it scaled. */
export function step(
  m: PetModel,
  dtMs: number,
  inputs: readonly HardwareInputEvent[],
  env: SensorFrame,
  out: Effect[],
): void {
  const scaled = dtMs * env.timeScale;
  for (const ev of inputs) {
    if (ev.type === "usb" && ev.plugged !== m.plugged) {
      m.plugged = ev.plugged;
      news(m);
      out.push({ kind: "sfx", id: ev.plugged ? "charge" : "blip" });
      out.push({ kind: "save" });
    }
  }
  battery(m, scaled);
  m.newsMs = Math.min(T.METERS_MS, m.newsMs + dtMs);

  if (m.state === S.Boot) {
    m.stateMs += dtMs;
    fireBeats(m, out);
    if (m.stateMs >= SCRIPTS[S.Boot].ms) enter(m, afterBoot(m), out);
    return;
  }
  if (m.state === S.Adopt) {
    m.stateMs += dtMs;
    return;
  }
  if (m.state === S.Dead) {
    m.stateMs += dtMs;
    // Any power wakes it: the cable, or a battery that holds a charge
    // again (the lab's slider; on the device, a swapped cell). Only the
    // cable gets the scene of relief; on a charge alone the pet carries
    // on, and begs for the cable if that charge is low.
    if (m.plugged || m.battery > 0) {
      if (m.plugged) m.battery = Math.max(m.battery, 5);
      const awake = m.plugged ? S.Charged : S.Idle;
      enter(m, m.left ? S.Gone : awake, out);
    }
    return;
  }
  if (m.battery <= 0 && !m.plugged) {
    enter(m, S.Dead, out);
    return;
  }
  if (!NO_DECAY.has(m.state)) decay(m, scaled);

  for (const ev of inputs) onInput(m, ev, out);
  if (shaken(m, dtMs, env)) enter(m, S.Shake, out);

  m.stateMs += dtMs;
  fireBeats(m, out);
  update(m, dtMs, env, out);

  const script = SCRIPTS[m.state];
  if (script.ms > 0 && m.stateMs >= script.ms) {
    enter(m, script.next ?? S.Idle, out);
  } else if (script.choice && m.stateMs >= T.CHOICE_TIMEOUT_MS) {
    choose(m, script.choice.safe === "yes" ? 0 : 1, out);
  }
  if (m.state === S.Idle) idle(m, scaled, out);
}

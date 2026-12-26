// What each interactive state does with a touch and with the passing of
// time: the menu, feeding, pats, the soup game, the shake. petFsm.ts calls
// in here once per input and once per tick.

import { FEED_LINES, MENU, SCRIPTS, SOUP_LINES } from "./dialogue.ts";
import { addStats, setCaption } from "./model.ts";
import { choose, enter } from "./petFsm.ts";
import * as T from "./tuning.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type HardwareInputEvent,
  type PetModel,
  type SensorFrame,
} from "./types.ts";

const S = PetState;

/** True on the tick in which the state's clock crosses a multiple of `ms`. */
function every(m: PetModel, dtMs: number, ms: number): boolean {
  return Math.floor(m.stateMs / ms) !== Math.floor((m.stateMs - dtMs) / ms);
}

function onMenu(m: PetModel, ev: HardwareInputEvent, out: Effect[]): void {
  const n = MENU.length;
  let move = 0;
  if (ev.type === "swipe") move = ev.step;
  if (ev.type === "tap" && ev.x < T.MENU_EDGE) move = -1;
  if (ev.type === "tap" && ev.x >= SCREEN - T.MENU_EDGE) move = 1;
  if (move !== 0) {
    m.menu = (m.menu + move + n) % n;
    m.timer = 0;
    out.push({ kind: "sfx", id: "blip" });
  } else if (ev.type === "tap") {
    out.push({ kind: "sfx", id: "confirm" });
    enter(m, MENU[m.menu]?.go ?? S.Idle, out);
  }
}

/** One touch event, routed by the current state. */
export function onInput(
  m: PetModel,
  ev: HardwareInputEvent,
  out: Effect[],
): void {
  if (ev.type === "usb") return;
  if (SCRIPTS[m.state].choice) {
    if (ev.type === "swipe") {
      m.cursor = ev.step > 0 ? 1 : 0;
      out.push({ kind: "sfx", id: "blip" });
    } else if (ev.type === "tap") {
      choose(
        m,
        ev.y >= T.CHOICE_Y ? (ev.x < SCREEN / 2 ? 0 : 1) : m.cursor,
        out,
      );
    }
    return;
  }
  switch (m.state) {
    // Begging for the cable (BATTERY_LOW), the pet is still awake: it
    // takes what the idle pet takes, and begs again once that is over.
    case S.Idle:
    case S.BatteryLow:
    case S.Boop:
    case S.PatEnd:
      if (ev.type === "rub") enter(m, S.Pat, out);
      else if (m.state === S.Boop || m.state === S.PatEnd) break;
      else if (ev.type === "tap") enter(m, S.Boop, out);
      else if (ev.type === "swipe") {
        out.push({ kind: "sfx", id: "select" });
        enter(m, S.Menu, out);
      }
      break;
    case S.Menu:
      onMenu(m, ev, out);
      break;
    case S.Feed:
      if (ev.type === "tap") {
        const free = m.snacks.indexOf(-1);
        if (free >= 0) {
          m.snacks[free] = T.SNACK_START_Y;
          out.push({ kind: "sfx", id: "whoosh" });
        }
      }
      break;
    case S.Pat:
      if (ev.type === "rub") {
        m.timer = 0;
        addStats(m, { affection: 0.8 });
      }
      break;
    case S.PatAsk:
      if (ev.type === "rub") enter(m, S.Pat, out);
      break;
    case S.Style:
      if (ev.type === "tap") enter(m, S.Style, out);
      break;
    case S.Hiccup:
      if (ev.type === "tap") enter(m, S.HiccupCured, out);
      break;
    case S.Chore:
      if (ev.type === "tap") enter(m, S.ChorePraised, out);
      break;
    default:
      break;
  }
}

function feed(m: PetModel, dtMs: number, out: Effect[]): void {
  let airborne = false;
  for (let i = 0; i < m.snacks.length; i++) {
    const y = m.snacks[i] ?? -1;
    if (y < 0) continue;
    const next = y + dtMs * T.SNACK_SPEED;
    if (next < T.SNACK_MOUTH_Y) {
      m.snacks[i] = next;
      airborne = true;
      continue;
    }
    m.snacks[i] = -1;
    m.timer = 0;
    m.stage.sub = "";
    addStats(m, { fullness: T.SNACK_FULLNESS });
    out.push({ kind: "sfx", id: "crunch" }, { kind: "buzz", pattern: [20] });
    if (m.stats.fullness >= 100) {
      setCaption(m, FEED_LINES.balloon);
    }
  }
  m.timer += dtMs;
  const chewing = !airborne && m.stateMs > 500 && m.timer < 900;
  m.stage.face = chewing
    ? Math.floor(m.timer / 150) % 2 === 0
      ? "chewA"
      : "chewB"
    : "happy";
  if (airborne || m.stateMs < 500) return;
  if (m.timer > 1200 && !m.stage.sub) {
    const f = m.stats.fullness;
    m.stage.sub =
      f >= 90 ? FEED_LINES.full : f < 60 ? FEED_LINES.more : FEED_LINES.nice;
    // Both lines short of full ask for another tap.
    m.stage.pulse = f < 90;
  }
  if (m.timer > 2800) enter(m, S.Idle, out);
}

function soup(
  m: PetModel,
  dtMs: number,
  env: SensorFrame,
  out: Effect[],
): void {
  m.timer += dtMs;
  if (env.mic >= T.MIC_BLOW) m.heat -= dtMs / T.SOUP_COOL_MS;
  else m.heat = Math.min(1, m.heat + dtMs / 20000);
  const stage = m.heat > 0.66 ? 2 : m.heat > 0.33 ? 1 : 0;
  setCaption(m, SOUP_LINES[stage]);
  if (m.heat <= 0) enter(m, S.SoupDone, out);
  else if (m.timer >= T.SOUP_TIMEOUT_MS) enter(m, S.SoupFail, out);
}

function shake(
  m: PetModel,
  dtMs: number,
  env: SensorFrame,
  out: Effect[],
): void {
  m.timer = env.shaking ? 0 : m.timer + dtMs;
  if (env.shaking && every(m, dtMs, 220)) {
    out.push({ kind: "buzz", pattern: [30] });
  }
  if (m.timer >= T.SHAKE_STOP_MS || m.stateMs >= T.SHAKE_MAX_MS) {
    enter(m, S.Dizzy, out);
  }
}

/** One tick of whatever the current state does over time. */
export function update(
  m: PetModel,
  dtMs: number,
  env: SensorFrame,
  out: Effect[],
): void {
  switch (m.state) {
    case S.Menu:
      m.timer += dtMs;
      if (m.timer >= T.MENU_TIMEOUT_MS) enter(m, S.Idle, out);
      break;
    case S.Feed:
      feed(m, dtMs, out);
      break;
    case S.Pat:
      m.timer += dtMs;
      if (every(m, dtMs, 280)) out.push({ kind: "buzz", pattern: [12] });
      if (every(m, dtMs, 700)) out.push({ kind: "sfx", id: "heart" });
      if (m.timer >= T.PAT_END_MS) enter(m, S.PatEnd, out);
      break;
    case S.Hiccup:
      if (every(m, dtMs, 1100)) {
        out.push({ kind: "sfx", id: "hic" }, { kind: "buzz", pattern: [25] });
      }
      break;
    case S.SoupBlow:
      soup(m, dtMs, env, out);
      break;
    case S.Shake:
      shake(m, dtMs, env, out);
      break;
    case S.BatteryLow:
      if (m.plugged || m.battery >= T.BATTERY_LOW) enter(m, S.Charged, out);
      break;
    default:
      break;
  }
}

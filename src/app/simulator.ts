// The simulator loop: restores the pet, ticks the engine 24 times a second,
// hands its effects to the hardware adapter, draws each frame and publishes
// a snapshot for the page. It also holds the lab's override actions, since
// it is the one owner of the model.

import { createView, render } from "../engine/draw/scene.ts";
import { createFb } from "../engine/fb.ts";
import { clamp, createModel } from "../engine/model.ts";
import { cleanTakes, restore, serialize } from "../engine/persist.ts";
import { adopt, enter, preview, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import {
  PetState,
  type Effect,
  type Look,
  type PetModel,
  type PetStateId,
  type StatKey,
} from "../engine/types.ts";
import type { VoiceMode, WebHal } from "../hal/types.ts";
import { simStore, type TimeScale } from "../store/simStore.ts";

/** A tab left in the background must not replay minutes of ticks at once. */
const MAX_FRAME_MS = 250;
const SAVE_EVERY_MS = 5000;
/** About five snapshots a second: enough for sliders and readouts. */
const PUBLISH_EVERY_MS = 200;
/** What the lab's "Battery low" scene drains the battery to. */
const LOW_BATTERY_DEMO = 12;

export type Simulator = ReturnType<typeof createSimulator>;

function seedNow(): number {
  return Date.now() >>> 0;
}

export function createSimulator(hal: WebHal) {
  let m: PetModel = restore(hal.load(), Date.now(), seedNow());
  const fb = createFb();
  const view = createView();
  const effects: Effect[] = [];
  let timeScale: TimeScale = 1;
  let muted = false;
  let voice: VoiceMode = "speech";
  let last = performance.now();
  let acc = 0;
  let sinceSave = 0;
  let sincePublish = 0;
  let raf = 0;

  function save(): void {
    sinceSave = 0;
    hal.save(serialize(m, Date.now()));
  }

  function caption(): string {
    const st = m.stage;
    if (st.big) return st.big.replace("|", ". ");
    return [st.caption, st.sub].filter(Boolean).join(". ");
  }

  function publish(): void {
    sincePublish = 0;
    simStore.set({
      state: m.state,
      adopted: m.name !== "" && m.state !== PetState.Adopt,
      name: m.name,
      stats: {
        fullness: Math.round(m.stats.fullness),
        affection: Math.round(m.stats.affection),
        ego: Math.round(m.stats.ego),
      },
      battery: Math.round(m.battery),
      plugged: m.plugged,
      mic: Math.round(hal.sensors().mic * 20) / 20,
      micOn: hal.micOn(),
      motionOn: hal.motionOn(),
      muted,
      voice,
      timeScale,
      flip: m.flip,
      caption: caption(),
    });
  }

  /** Hands the engine's requests to the hardware; "save" is ours. */
  function flush(): void {
    let wantSave = false;
    for (const effect of effects) {
      if (effect.kind === "save") wantSave = true;
      else hal.perform(effect);
    }
    effects.length = 0;
    if (wantSave) save();
  }

  function tick(): void {
    const sensors = hal.sensors();
    step(
      m,
      TICK_MS,
      hal.pollInputs(),
      { mic: sensors.mic, shaking: sensors.shaking, timeScale },
      effects,
    );
    flush();
    render(fb, m, view, TICK_MS);
    sinceSave += TICK_MS;
    sincePublish += TICK_MS;
    if (sinceSave >= SAVE_EVERY_MS) save();
    if (sincePublish >= PUBLISH_EVERY_MS) publish();
  }

  function frame(now: number): void {
    acc += Math.min(MAX_FRAME_MS, now - last);
    last = now;
    let ticked = false;
    while (acc >= TICK_MS) {
      acc -= TICK_MS;
      tick();
      ticked = true;
    }
    if (ticked) hal.present(fb, m.flip);
    raf = requestAnimationFrame(frame);
  }

  // A hidden tab stops getting frames; save before the browser may drop it.
  function onVisibility(): void {
    if (document.visibilityState === "hidden") save();
  }

  /** Runs an engine call that may emit effects, then shows the result. */
  function act(fn: (out: Effect[]) => void): void {
    fn(effects);
    flush();
    publish();
  }

  function home(): boolean {
    return m.name !== "" && m.state !== PetState.Adopt && !m.left;
  }

  document.addEventListener("visibilitychange", onVisibility);
  render(fb, m, view, 0);
  hal.present(fb, m.flip);
  publish();
  raf = requestAnimationFrame(frame);

  return {
    /** Starts a scene from the lab. Only BOOT works with nobody home. */
    trigger(state: PetStateId): void {
      if (state === PetState.Adopt) return;
      if (state !== PetState.Boot && !home()) return;
      hal.stopSound();
      if (state === PetState.Boot) m.awayMs = 0;
      if (state === PetState.BatteryLow) {
        // The scene ends itself the moment the battery reads fine.
        m.battery = Math.min(m.battery, LOW_BATTERY_DEMO);
        m.plugged = false;
      }
      act((out) => enter(m, state, out));
    },
    setStat(key: StatKey, value: number): void {
      m.stats[key] = clamp(value, 0, 100);
      publish();
    },
    setBattery(value: number): void {
      m.battery = clamp(value, 0, 100);
      publish();
    },
    setPlugged(plugged: boolean): void {
      hal.setPlugged(plugged);
    },
    setTimeScale(scale: TimeScale): void {
      timeScale = scale;
      publish();
    },
    setMuted(on: boolean): void {
      muted = on;
      hal.setMuted(on);
      publish();
    },
    setVoice(mode: VoiceMode): void {
      voice = mode;
      hal.setVoice(mode);
      publish();
    },
    /** Shows a name and look on the adoption screen as they are picked. */
    previewAdoption(name: string, look: Look): void {
      preview(m, name, look);
    },
    /** False when the name holds nothing the screen can show. */
    adopt(name: string, look: Look): boolean {
      let ok = false;
      act((out) => {
        ok = adopt(m, name, look, out);
      });
      return ok;
    },
    setTakes(raw: string): void {
      m.takes = cleanTakes(raw);
      save();
    },
    takes(): string[] {
      return [...m.takes];
    },
    /** A device fresh out of the box: nobody home, nothing saved but that. */
    factoryReset(): void {
      hal.stopSound();
      m = createModel(seedNow());
      save();
      publish();
    },
    /** The button stand-in for a swipe: +1 is "next". */
    nav(stepBy: -1 | 1): void {
      hal.pushInput({ type: "swipe", step: stepBy });
    },
    /** The button stand-in for a tap on the middle of the screen. */
    select(): void {
      hal.pushInput({ type: "tap", x: 24, y: 24 });
    },
    save,
    dispose(): void {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      save();
    },
  };
}

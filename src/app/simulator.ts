// The simulator loop: restores the pet, ticks the engine 24 times a second,
// hands its effects to the hardware adapter, draws each frame and publishes
// a snapshot for the page. It also holds the lab's override actions, since
// it is the one owner of the model.

import { acceptsOf } from "../engine/accepts.ts";
import { VOICE_LINES } from "../engine/dialogue.ts";
import { createView, render } from "../engine/draw/scene.ts";
import { createFb } from "../engine/fb.ts";
import { clamp, createModel, news } from "../engine/model.ts";
import { cleanTakes, restore, serialize } from "../engine/persist.ts";
import { adopt, enter, preview, step } from "../engine/petFsm.ts";
import { TICK_MS } from "../engine/tuning.ts";
import { replaceTakes } from "../engine/variety.ts";
import {
  PetState,
  SCREEN,
  type Effect,
  type Look,
  type PetModel,
  type PetStateId,
  type StatKey,
} from "../engine/types.ts";
import { cleanVoice, type PetVoice } from "../engine/voices.ts";
import type { VoiceMode, WebHal } from "../hal/types.ts";
import { simStore, type TimeScale } from "../store/simStore.ts";
import { captionOf } from "./caption.ts";
import { acceptsKey, canTrigger, sceneBlock } from "./controls.ts";
import {
  createTrial,
  dropLook,
  keepLook,
  lookKey,
  toSave,
  tryLook,
} from "./lookTrial.ts";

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
  // A press of Shake or Blow counts from where the pet takes it.
  hal.askTakes(() => acceptsOf(m));
  const fb = createFb();
  const view = createView();
  const effects: Effect[] = [];
  /** The pet's real look while the creator tries others on it. */
  const trial = createTrial();
  let timeScale: TimeScale = 1;
  let muted = false;
  let voice: VoiceMode = "speech";
  /** Which of VOICE_LINES the owner heard last. */
  let tried = 0;
  let last = performance.now();
  let acc = 0;
  let sinceSave = 0;
  let sincePublish = 0;
  let raf = 0;

  function save(): void {
    sinceSave = 0;
    hal.save(serialize(toSave(m, trial), Date.now()));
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
      speech: hal.speech(),
      timeScale,
      flip: m.flip,
      look: lookKey(m.look),
      caption: captionOf(m),
      accepts: acceptsKey(m),
      sceneBlock: sceneBlock(m),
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
    // A new scene shows on the page at once: the creator's preview and the
    // spoken caption do not wait for the next snapshot. So does a change
    // in what the pet takes inside a scene (a full plate while feeding).
    const snap = simStore.getSnapshot();
    const moved = m.state !== snap.state || acceptsKey(m) !== snap.accepts;
    if (moved || sincePublish >= PUBLISH_EVERY_MS) publish();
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

  document.addEventListener("visibilitychange", onVisibility);
  render(fb, m, view, 0);
  hal.present(fb, m.flip);
  publish();
  raf = requestAnimationFrame(frame);

  return {
    /** Starts a scene from the lab, when controls.ts says it can run. */
    trigger(state: PetStateId): void {
      if (!canTrigger(m, state)) return;
      hal.stopSound();
      if (state === PetState.Boot) m.awayMs = 0;
      if (state === PetState.BatteryLow) {
        // The scene ends itself the moment the battery reads fine.
        m.battery = Math.min(m.battery, LOW_BATTERY_DEMO);
        m.plugged = false;
      }
      // A hand on the lab is the owner being there: this run counts.
      m.untouched = 0;
      act((out) => enter(m, state, out));
    },
    setStat(key: StatKey, value: number): void {
      m.stats[key] = clamp(value, 0, 100);
      // No scene shows what the slider did: the idle meters come back.
      news(m);
      publish();
    },
    setBattery(value: number): void {
      m.battery = clamp(value, 0, 100);
      news(m);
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
    adopt(name: string, look: Look, petVoice: PetVoice): boolean {
      let ok = false;
      act((out) => {
        trial.kept = null;
        ok = adopt(m, name, look, out, petVoice);
      });
      if (ok) hal.forgetLine();
      return ok;
    },
    /** The pet's look as it is drawn right now. */
    look(): Look {
      return { ...m.look };
    },
    /**
     * Puts another look on the pet that lives here, for as long as the
     * creator is open: its needs and its scene go on untouched, except
     * that the device's menu closes (lookTrial.ts). The look is not saved
     * until keepLook().
     */
    tryLook(look: Look): void {
      act((out) => tryLook(m, trial, look, out));
    },
    /**
     * Makes the look on the device the pet's own, and `petVoice` its
     * voice. An empty name keeps the name; false, and nothing kept, when
     * the name holds nothing the screen can show.
     */
    keepLook(rawName: string, petVoice: PetVoice): boolean {
      if (!keepLook(m, trial, rawName)) return false;
      hal.forgetLine();
      m.voice = cleanVoice(petVoice);
      save();
      publish();
      return true;
    },
    /** Takes the tried look off again. */
    dropLook(): void {
      dropLook(m, trial);
      hal.forgetLine();
      publish();
    },
    petVoice(): PetVoice {
      return { ...m.voice };
    },
    /** Lets the owner hear a voice; `another` moves on to the next line. */
    hearVoice(petVoice: PetVoice, another: boolean): void {
      if (another) tried = (tried + 1) % VOICE_LINES.length;
      hal.hear(VOICE_LINES[tried] ?? "", petVoice);
      publish();
    },
    setTakes(raw: string): void {
      replaceTakes(m, cleanTakes(raw));
      save();
    },
    takes(): string[] {
      return [...m.takes];
    },
    /** A device fresh out of the box: nobody home, nothing saved but that. */
    factoryReset(): void {
      hal.stopSound();
      m = createModel(seedNow());
      trial.kept = null;
      // Every lab setting goes back to what a first launch has.
      timeScale = 1;
      voice = "speech";
      hal.setVoice(voice);
      muted = false;
      hal.setMuted(false);
      save();
      publish();
    },
    /** The button stand-in for a swipe: +1 is "next". */
    nav(stepBy: -1 | 1): void {
      hal.pushInput({ type: "swipe", step: stepBy });
    },
    /** The button stand-in for a tap on the middle of the screen. */
    select(): void {
      hal.pushInput({ type: "tap", x: SCREEN / 2, y: SCREEN / 2 });
    },
    save,
    dispose(): void {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      save();
    },
  };
}

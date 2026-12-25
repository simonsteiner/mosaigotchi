// The lab's wiring: every control overrides something in the simulator, and
// every readout follows the store. A slider follows the pet too, except
// while a pointer holds it, so decay never pulls it out from under a thumb.

import { sceneRuns, type SceneBlock } from "../app/controls.ts";
import type { Simulator } from "../app/simulator.ts";
import type { PetStateId, StatKey } from "../engine/types.ts";
import { buildSpritesHeader } from "../hal/cExporter.ts";
import type { VoiceMode, WebHal } from "../hal/types.ts";
import {
  simStore,
  type SimSnapshot,
  type TimeScale,
} from "../store/simStore.ts";
import { byId, rest, resting } from "./dom.ts";
import { takesStatus } from "./takes.ts";

const STATS: readonly StatKey[] = ["fullness", "affection", "ego"];
/** How long "Really reset?" waits for the second click. */
const ARM_MS = 3000;

/** A range input that follows `read` unless a pointer is on it. */
function follow(input: HTMLInputElement): (value: number) => void {
  let held = false;
  input.addEventListener("pointerdown", () => (held = true));
  for (const type of ["pointerup", "pointercancel", "change", "blur"]) {
    input.addEventListener(type, () => (held = false));
  }
  return (value) => {
    if (!held) input.value = String(value);
  };
}

function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // The click only queues the download; give it a moment to read the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * A sensor's answer to being asked. One that throws is a no: the button
 * that asked rests meanwhile, and has to come back whatever happened.
 */
async function answer(ask: () => Promise<boolean>): Promise<boolean> {
  try {
    return await ask();
  } catch {
    return false;
  }
}

/** Why the scene buttons rest, as the fold says it. */
const SCENE_NOTES: Record<SceneBlock, string> = {
  "": "",
  nobody: "Nobody lives here: only Boot runs until a pet moves in.",
  power: "The battery is empty: plug in the cable or raise the battery first.",
};

function initScenes(sim: Simulator): (s: SimSnapshot) => void {
  const note = byId("scene-note", HTMLElement);
  const buttons = [
    ...document.querySelectorAll<HTMLButtonElement>("button[data-scene]"),
  ];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      sim.trigger(button.dataset.scene as PetStateId);
    });
  }
  // A scene that cannot run rests, and the note says what it waits for.
  return (s) => {
    for (const button of buttons) {
      const runs = sceneRuns(s.sceneBlock, button.dataset.scene as PetStateId);
      rest(button, !runs);
    }
    note.hidden = s.sceneBlock === "";
    const text = SCENE_NOTES[s.sceneBlock];
    if (note.textContent !== text) note.textContent = text;
  };
}

function initNeeds(sim: Simulator): (s: SimSnapshot) => void {
  const rows = STATS.map((key) => {
    const input = byId(`stat-${key}`, HTMLInputElement);
    input.addEventListener("input", () => {
      sim.setStat(key, input.valueAsNumber);
    });
    return {
      key,
      set: follow(input),
      out: byId(`stat-${key}-out`, HTMLElement),
    };
  });
  return (s) => {
    for (const row of rows) {
      row.set(s.stats[row.key]);
      row.out.textContent = String(s.stats[row.key]);
    }
  };
}

function initHardware(sim: Simulator, hal: WebHal): (s: SimSnapshot) => void {
  const battery = byId("battery", HTMLInputElement);
  const batteryOut = byId("battery-out", HTMLElement);
  const usb = byId("usb-switch", HTMLButtonElement);
  const mic = byId("mic-enable", HTMLButtonElement);
  const micMeter = byId("mic-meter", HTMLElement);
  const micStatus = byId("mic-status", HTMLElement);
  const motion = byId("motion-enable", HTMLButtonElement);
  const motionStatus = byId("motion-status", HTMLElement);
  const voice = byId("voice", HTMLSelectElement);
  const setBattery = follow(battery);

  battery.addEventListener("input", () => {
    sim.setBattery(battery.valueAsNumber);
  });
  usb.addEventListener("click", () => {
    sim.setPlugged(!simStore.getSnapshot().plugged);
  });
  voice.addEventListener("change", () => {
    sim.setVoice(voice.value as VoiceMode);
  });

  // Both sensor buttons rest while the browser asks and once the sensor
  // is on: the focus stays on the button meanwhile.
  mic.addEventListener("click", async () => {
    if (resting(mic)) return;
    rest(mic, true);
    mic.textContent = "Asking for the microphone…";
    const ok = await answer(() => hal.enableMic());
    rest(mic, ok);
    mic.textContent = ok ? "Microphone is on" : "Use the microphone";
    // A no has more causes than a refusal (no microphone at all, one the
    // browser allowed and could not start), so the line names none.
    micStatus.textContent = ok
      ? "Blow at the device: past the mark, the soup cools."
      : "The microphone did not start. Hold Blow instead. If the browser blocked it, allow it in the site settings.";
  });

  motion.addEventListener("click", async () => {
    if (resting(motion)) return;
    rest(motion, true);
    const ok = await answer(() => hal.enableMotion());
    rest(motion, ok);
    motion.textContent = ok ? "Motion sensor is on" : "Use the motion sensor";
    motionStatus.textContent = ok
      ? "Shake the phone and the pet feels it."
      : "No motion sensor answered here. Hold Shake or the S key.";
  });

  return (s) => {
    setBattery(s.battery);
    batteryOut.textContent = `${s.battery}%`;
    usb.setAttribute("aria-checked", String(s.plugged));
    const level = Math.round(s.mic * 100);
    micMeter.style.setProperty("--level", `${level}%`);
    micMeter.setAttribute("aria-valuenow", String(level));
    if (voice.value !== s.voice) voice.value = s.voice;
  };
}

function initTime(sim: Simulator): (s: SimSnapshot) => void {
  const radios = [
    ...document.querySelectorAll<HTMLInputElement>('input[name="time-scale"]'),
  ];
  for (const radio of radios) {
    radio.addEventListener("change", () => {
      if (radio.checked) sim.setTimeScale(Number(radio.value) as TimeScale);
    });
  }
  return (s) => {
    for (const radio of radios) {
      radio.checked = Number(radio.value) === s.timeScale;
    }
  };
}

function initTakes(sim: Simulator): () => void {
  const takes = byId("takes", HTMLTextAreaElement);
  const status = byId("takes-status", HTMLElement);
  takes.value = sim.takes().join("\n");
  takes.addEventListener("input", () => (status.textContent = ""));
  takes.addEventListener("change", () => {
    const typed = takes.value;
    sim.setTakes(typed);
    // Show what the screen can actually say, and say what was left out.
    const kept = sim.takes();
    takes.value = kept.join("\n");
    status.textContent = takesStatus(typed, kept);
  });
  return () => {
    takes.value = "";
    status.textContent = "";
  };
}

function initFirmware(sim: Simulator, afterReset: () => void): void {
  const reset = byId("factory-reset", HTMLButtonElement);
  let armed: ReturnType<typeof setTimeout> | undefined;

  byId("download-sprites", HTMLButtonElement).addEventListener("click", () => {
    download("sprites.h", buildSpritesHeader());
  });

  function disarm(): void {
    clearTimeout(armed);
    armed = undefined;
    delete reset.dataset.armed;
    reset.textContent = "Factory reset";
  }

  // Wiping the pet takes two clicks: the first only asks.
  reset.addEventListener("click", () => {
    if (armed === undefined) {
      reset.dataset.armed = "1";
      reset.textContent = "Really reset?";
      armed = setTimeout(disarm, ARM_MS);
      return;
    }
    disarm();
    sim.factoryReset();
    afterReset();
  });
}

/**
 * `onReset` runs after a factory reset: the lab is hidden by then, and the
 * creator that took its place gets the keyboard.
 */
export function initLab(
  sim: Simulator,
  hal: WebHal,
  onReset: () => void,
): void {
  const lab = byId("lab", HTMLElement);
  const stateId = byId("state-id", HTMLElement);
  const petId = byId("pet-id", HTMLElement);
  const showNeeds = initNeeds(sim);
  const showHardware = initHardware(sim, hal);
  const showTime = initTime(sim);
  const clearTakes = initTakes(sim);
  const showScenes = initScenes(sim);
  initFirmware(sim, () => {
    clearTakes();
    // The next owner finds the lab as a first launch has it.
    for (const fold of lab.querySelectorAll("details")) fold.open = false;
    onReset();
  });

  function show(s: SimSnapshot): void {
    stateId.textContent = s.state;
    petId.textContent = s.name;
    showNeeds(s);
    showScenes(s);
    showHardware(s);
    showTime(s);
  }
  simStore.subscribe(show);
  show(simStore.getSnapshot());
}

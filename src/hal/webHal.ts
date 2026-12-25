// The browser's hardware adapter: wires the screen, the touch panel, the
// motion sensor, the microphone, the buzzer, the voice and storage into the
// one interface the simulator loop talks to.

import type { Effect, HardwareInputEvent } from "../engine/types.ts";
import { createAudio } from "./audio.ts";
import { createDisplay, snapDevice } from "./display.ts";
import { createMic } from "./mic.ts";
import { createMotion } from "./motion.ts";
import { PAT_AT, RUB_EVERY_MS, createPointer } from "./pointer.ts";
import type { WebHal } from "./types.ts";
import { createVoice } from "./voice.ts";

export const SAVE_KEY = "mosaigotchi.save.v1";
/** Shorter than this and the bezel's jitter cannot be seen. */
const BUZZ_MIN_MS = 120;

export interface WebHalElements {
  /** The focusable element over the screen that takes touches and keys. */
  screen: HTMLElement;
  canvas: HTMLCanvasElement;
  glow: HTMLCanvasElement;
  /** Gets data-buzz="1" while the device vibrates. */
  bezel: HTMLElement;
  /** The whole device, and the box the page lays out for it. */
  device: HTMLElement;
  slot: HTMLElement;
}

function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

export function createWebHal(els: WebHalElements): WebHal {
  const audio = createAudio();
  const voice = createVoice(audio);
  const mic = createMic(audio.context);
  const motion = createMotion();
  // Before the display measures its canvas: the device takes its size.
  const stopSnap = snapDevice(els.slot, els.device);
  const display = createDisplay(els.canvas, els.glow);
  let queue: HardwareInputEvent[] = [];
  let shakeHeld = false;
  let blowHeld = false;
  let patHeld = false;
  let lastPat = -RUB_EVERY_MS;
  let buzzTimer: ReturnType<typeof setTimeout> | undefined;

  const stopPointer = createPointer(els.screen, (ev) => queue.push(ev));

  // P, S and B stand in for patting the pet, shaking the device and
  // blowing on it, as long as the owner is not typing a name.
  function onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    const down = e.type === "keydown";
    const key = e.key.toLowerCase();
    if (key === "s") shakeHeld = down;
    else if (key === "b") blowHeld = down;
    else if (key === "p") patHeld = down;
  }

  // A key released while another window has focus never reports its keyup.
  function onBlur(): void {
    shakeHeld = false;
    blowHeld = false;
    patHeld = false;
  }

  // A held pat is a hand that keeps rubbing: one rub now and one every
  // RUB_EVERY_MS, as a finger on the screen gives.
  function pat(): void {
    const now = performance.now();
    if (!patHeld || now - lastPat < RUB_EVERY_MS) return;
    lastPat = now;
    queue.push({ type: "rub", x: PAT_AT.x, y: PAT_AT.y });
  }

  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  function buzz(pattern: readonly number[]): void {
    if ("vibrate" in navigator) {
      try {
        navigator.vibrate([...pattern]);
      } catch {
        // Refused without a user gesture; the bezel still shows it.
      }
    }
    // Desktops have no motor: the bezel jitters instead (CSS reads the
    // attribute).
    const total = pattern.reduce((sum, ms) => sum + ms, 0);
    els.bezel.dataset.buzz = "1";
    clearTimeout(buzzTimer);
    buzzTimer = setTimeout(
      () => delete els.bezel.dataset.buzz,
      Math.max(BUZZ_MIN_MS, total),
    );
  }

  function perform(effect: Effect): void {
    switch (effect.kind) {
      case "say":
        voice.say(effect.text, effect.pitch);
        break;
      case "sfx":
        audio.sfx(effect.id);
        break;
      case "tune":
        audio.tune(effect.id);
        break;
      case "buzz":
        buzz(effect.pattern);
        break;
      default:
        // "save" belongs to the simulator loop, which owns the model.
        break;
    }
  }

  return {
    pollInputs() {
      pat();
      const events = queue;
      queue = [];
      return events;
    },
    sensors() {
      return {
        mic: blowHeld ? 1 : mic.level(),
        shaking: shakeHeld || motion.shaking(),
      };
    },
    present: display.present,
    perform,
    load() {
      try {
        return localStorage.getItem(SAVE_KEY);
      } catch {
        // Storage is blocked (private mode, a strict policy): start fresh.
        return null;
      }
    },
    save(text) {
      try {
        localStorage.setItem(SAVE_KEY, text);
      } catch {
        // Blocked or full: the pet lives for this visit only.
      }
    },
    pushInput(ev) {
      queue.push(ev);
    },
    setPlugged(plugged) {
      queue.push({ type: "usb", plugged });
    },
    holdShake(on) {
      shakeHeld = on;
    },
    holdBlow(on) {
      blowHeld = on;
    },
    holdPat(on) {
      patHeld = on;
    },
    enableMic() {
      // The analyser hangs off the audio context, which a tap must start.
      audio.unlock();
      return mic.enable();
    },
    micOn: mic.on,
    enableMotion: motion.enable,
    motionOn: motion.on,
    setMuted(muted) {
      audio.setMuted(muted);
      voice.setMuted(muted);
    },
    setVoice: voice.setMode,
    unlockAudio: audio.unlock,
    stopSound() {
      audio.stop();
      voice.stop();
    },
    dispose() {
      stopPointer();
      stopSnap();
      display.dispose();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      clearTimeout(buzzTimer);
      delete els.bezel.dataset.buzz;
      motion.dispose();
      mic.dispose();
      audio.stop();
      voice.stop();
    },
  };
}

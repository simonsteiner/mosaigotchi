// The hardware abstraction layer: the handful of things the engine needs
// from a device. webHal.ts implements it with browser APIs; the firmware
// implements the same interface over the touch panel, IMU, I2S microphone,
// display driver, buzzer and NVS.

import type { Effect, HardwareInputEvent } from "../engine/types.ts";
import type { PetVoice } from "../engine/voices.ts";
import type { SpeechState } from "./speech.ts";

/** How the pet's lines are voiced. */
export type VoiceMode = "speech" | "babble" | "off";

export interface HardwareAdapter {
  /** The input events since the last call. */
  pollInputs(): HardwareInputEvent[];
  /** Microphone level (0 to 1) and whether the device is being shaken. */
  sensors(): { mic: number; shaking: boolean };
  /** Shows a frame of 80 * 80 palette indices; flip turns it 180 degrees. */
  present(fb: Uint8Array, flip: boolean): void;
  /** Speaks, beeps, plays or buzzes; a "save" effect is not for the HAL. */
  perform(effect: Effect): void;
  /** The saved pet, or null when there is none. */
  load(): string | null;
  save(text: string): void;
}

/** Which of the held sensors the pet takes right now. */
export interface Takes {
  readonly shake: boolean;
  readonly blow: boolean;
}

/** The browser's adapter, with the stand-ins a desktop needs. */
export interface WebHal extends HardwareAdapter {
  /** Queues an event from an on-page button. */
  pushInput(ev: HardwareInputEvent): void;
  /** Plugs or unplugs the simulated USB-C cable. */
  setPlugged(plugged: boolean): void;
  /** Stand-in for the accelerometer: true while a key or button is held. */
  holdShake(on: boolean): void;
  /** Stand-in for a hand rubbing the pet's head: pats it while held. */
  holdPat(on: boolean): void;
  /** Stand-in for the microphone: reads as full level while held. */
  holdBlow(on: boolean): void;
  /**
   * How the stand-ins ask what the pet takes right now: a press of Shake
   * or Blow that begins where the pet takes none gets no minimum length.
   */
  askTakes(read: () => Takes): void;
  /** Asks for the microphone; false when refused, missing or not started. */
  enableMic(): Promise<boolean>;
  micOn(): boolean;
  /** Asks for the motion sensor; false when refused or missing. */
  enableMotion(): Promise<boolean>;
  motionOn(): boolean;
  setMuted(muted: boolean): void;
  setVoice(mode: VoiceMode): void;
  /** Says a line in a voice the owner is trying, waiting for it to load. */
  hear(text: string, voice: PetVoice): void;
  /** Drops such a line if it is still waiting: the trying is over. */
  forgetLine(): void;
  /** Whether the speaking voice is there; it babbles until then. */
  speech(): SpeechState;
  /** Starts audio; browsers allow that only from a user gesture. */
  unlockAudio(): void;
  stopSound(): void;
  dispose(): void;
}

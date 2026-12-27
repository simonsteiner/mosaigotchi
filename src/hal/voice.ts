// The pet's voice: flat, unbothered, and made here. A small speech engine
// we serve ourselves reads the line (speech.ts); until it has loaded, where
// it cannot run, or when the owner prefers it, the line is babbled instead,
// one short beep per letter. The browser's own speech synthesis is never
// used: it can hand the line to a server without saying so.

import { settingsOf, type PetVoice } from "../engine/voices.ts";
import type { ChipAudio } from "./audio.ts";
import {
  createSpeech,
  type CreateSpeech,
  type Line,
  type SpeechState,
} from "./speech.ts";
import type { VoiceMode } from "./types.ts";

const BABBLE_HZ = 210;
const BABBLE_STEP_MS = 66;
const BABBLE_NOTE = 0.76;
const BABBLE_MAX = 40;
/** How far a beat's pitch (0 to 2) moves the voice, in log F0. */
const LIFT = 0.25;
/** Kept free at the end of a line's room: it starts a moment late. */
const LATE_MS = 120;

export interface Utterance {
  readonly text: string;
  readonly voice: PetVoice;
  /** Runs from 0 (low) to 2 (high); 1 is as the voice is. */
  readonly pitch: number;
  /** Ms until the scene moves on; 0 when nothing waits for it. */
  readonly room: number;
}

export interface Voice {
  /** Speaks a line, or babbles it when the voice is not there yet. */
  say(line: Utterance): void;
  /** Speaks a line the owner asked for: waits for the voice to load. */
  hear(line: Utterance): void;
  /** The owner is done trying voices: a line still waiting is dropped. */
  forget(): void;
  /** Sound is allowed now: fetches the voice, unless it is not wanted. */
  unlock(): void;
  state(): SpeechState;
  setMode(mode: VoiceMode): void;
  setMuted(muted: boolean): void;
  stop(): void;
  dispose(): void;
}

/**
 * The line as the speech engine should read it: a take is written in
 * capitals, which it might spell out.
 */
export function spoken(text: string): string {
  if (text !== text.toUpperCase()) return text;
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** True when the owner asked the browser to spare the connection. */
function sparing(): boolean {
  const nav = navigator as { connection?: { saveData?: boolean } };
  return nav.connection?.saveData === true;
}

export function createVoice(
  audio: Pick<ChipAudio, "context" | "tone">,
  makeSpeech: CreateSpeech = createSpeech,
): Voice {
  let mode: VoiceMode = "speech";
  let muted = false;
  let unlocked = false;
  let babbling: AudioScheduledSourceNode[] = [];
  /** What the owner asked to hear while the voice was still loading. */
  let waiting: Utterance | null = null;
  /** The line the speech engine was given last. */
  let given: Utterance | null = null;

  const speech = makeSpeech(audio.context, (lost) => {
    // A line that broke the engine is still owed, as beeps.
    const line = waiting ?? (lost ? given : null);
    waiting = null;
    if (line) say(line);
  });

  /** Ends what sounds. A line that waits for the voice goes on waiting. */
  function hush(): void {
    speech.stop();
    for (const node of babbling) {
      try {
        node.stop();
      } catch {
        // Already ended.
      }
    }
    babbling = [];
  }

  function stop(): void {
    waiting = null;
    hush();
  }

  function babble({ text, voice, pitch }: Utterance): void {
    const s = settingsOf(voice);
    const base = BABBLE_HZ * Math.exp(s.shift + (pitch - 1) * LIFT) * s.play;
    const step = BABBLE_STEP_MS / s.speed;
    [...text.toLowerCase()].slice(0, BABBLE_MAX).forEach((ch, i) => {
      // Spaces and punctuation are rests, which gives the line its rhythm.
      if (!/[a-z0-9äöü]/.test(ch)) return;
      const move = ((ch.codePointAt(0) ?? 0) % 9) - 4;
      const hz = base * (1 + move * 0.045);
      const node = audio.tone(hz, i * step, step * BABBLE_NOTE, 0.5);
      if (node) babbling.push(node);
    });
  }

  function speak(utterance: Utterance): boolean {
    const { text, voice, pitch, room } = utterance;
    given = utterance;
    const line: Line = {
      text: spoken(text),
      voice,
      lift: (pitch - 1) * LIFT,
      room: room > 0 ? Math.max(1, room - LATE_MS) : 0,
    };
    return speech.say(line);
  }

  function say(line: Utterance): void {
    hush();
    if (muted || mode === "off" || !line.text) return;
    if (mode === "speech" && speak(line)) return;
    babble(line);
  }

  /** Fetched only for somebody who will hear it. */
  function fetchVoice(): void {
    if (unlocked && !muted && mode === "speech" && !sparing()) speech.load();
  }

  return {
    say,
    hear(line) {
      if (muted || mode !== "speech") {
        say(line);
        return;
      }
      stop();
      // Set first: a voice that cannot even start settles at once.
      waiting = line;
      speech.load();
      if (speech.state() === "loading" || !waiting) return;
      waiting = null;
      say(line);
    },
    forget() {
      waiting = null;
    },
    unlock() {
      unlocked = true;
      fetchVoice();
    },
    state: speech.state,
    setMode(next) {
      mode = next;
      if (next !== "speech") stop();
      fetchVoice();
    },
    setMuted(next) {
      muted = next;
      if (next) stop();
      fetchVoice();
    },
    stop,
    dispose() {
      stop();
      speech.dispose();
    },
  };
}

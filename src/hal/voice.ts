// The pet's voice: flat, slow and unbothered. The browser's speech
// synthesis reads the line when it has a voice installed; when it has none
// (many Linux browsers), or the owner prefers it, the line is babbled
// instead, one short beep per letter.

import type { ChipAudio } from "./audio.ts";
import type { VoiceMode } from "./types.ts";

const BABBLE_STEP_MS = 55;
const BABBLE_NOTE_MS = 42;
const BABBLE_MAX = 40;

export interface Voice {
  /** Speaks a line; `pitch` runs from 0 (low) to 2 (high), 1 is normal. */
  say(text: string, pitch: number): void;
  setMode(mode: VoiceMode): void;
  setMuted(muted: boolean): void;
  stop(): void;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createVoice(audio: ChipAudio): Voice {
  const synth = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
  let mode: VoiceMode = "speech";
  let muted = false;
  let babbling: AudioScheduledSourceNode[] = [];
  // Chrome loads its voice list on the first ask, so ask early.
  synth?.getVoices();

  function pickVoice(): SpeechSynthesisVoice | null {
    const voices = synth?.getVoices() ?? [];
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
    return (
      english.find((v) => v.localService) ?? english[0] ?? voices[0] ?? null
    );
  }

  function stop(): void {
    synth?.cancel();
    for (const node of babbling) {
      try {
        node.stop();
      } catch {
        // Already ended.
      }
    }
    babbling = [];
  }

  function babble(text: string, pitch: number): void {
    const base = 200 * (0.55 + 0.5 * pitch);
    [...text.toLowerCase()].slice(0, BABBLE_MAX).forEach((ch, i) => {
      // Spaces and punctuation are rests, which gives the line its rhythm.
      if (!/[a-z0-9äöü]/.test(ch)) return;
      const step = ((ch.codePointAt(0) ?? 0) % 9) - 4;
      const node = audio.tone(
        base * (1 + step * 0.045),
        i * BABBLE_STEP_MS,
        BABBLE_NOTE_MS,
        0.5,
      );
      if (node) babbling.push(node);
    });
  }

  function say(text: string, pitch: number): void {
    stop();
    if (muted || mode === "off" || !text) return;
    const voice = mode === "speech" ? pickVoice() : null;
    if (!synth || !voice) {
      babble(text, pitch);
      return;
    }
    // Lower case, or a synthesiser may spell a capitalised word out.
    const line = new SpeechSynthesisUtterance(text.toLowerCase());
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 0.95;
    line.pitch = clamp(0.25 + pitch * 0.45, 0, 2);
    synth.speak(line);
  }

  return {
    say,
    setMode(next) {
      mode = next;
      if (next === "off") stop();
    },
    setMuted(next) {
      muted = next;
      if (next) stop();
    },
    stop,
  };
}

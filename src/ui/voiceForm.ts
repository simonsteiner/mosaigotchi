// The voice controls of the creator, as one value: reads a PetVoice out of
// them, writes one into them, and lets the owner hear every change. They
// sit in the creator's form but have no part in the look: creator.ts asks
// for the voice when the pet moves in or the changes are kept.

import type { Simulator } from "../app/simulator.ts";
import {
  DIALS,
  VOICE_EXAMPLES,
  cleanVoice,
  sameVoice,
  type PetVoice,
} from "../engine/voices.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { byId, rest, resting } from "./dom.ts";

export interface VoiceForm {
  read(): PetVoice;
  write(voice: PetVoice): void;
  /** True for a control that is the voice's and not the look's. */
  owns(target: EventTarget | null): boolean;
}

/** What stands between the owner and the voice they asked for, if a thing. */
export function voiceStatus(
  s: Pick<SimSnapshot, "muted" | "voice" | "speech">,
): string {
  if (s.muted) return "The sound is off. Turn it on under the device.";
  if (s.voice === "off") return "The lab has the voice switched off.";
  if (s.voice === "babble") return "The lab has the pet babbling.";
  if (s.speech === "loading")
    return "Getting the voice. This can take a moment.";
  if (s.speech === "failed") {
    return 'The voice did not load, so the pet babbles. Press "Hear it" to try again.';
  }
  if (s.speech === "idle") {
    return 'The pet babbles until the voice is here. Press "Hear it" to fetch it.';
  }
  return "Made on this device. No line it says is sent anywhere.";
}

export function initVoiceForm(sim: Simulator): VoiceForm {
  const section = byId("voice-picker", HTMLElement);
  const status = byId("voice-status", HTMLElement);
  const tone = byId("voice-tone", HTMLSelectElement);
  const dials = DIALS.map(({ key }) => ({
    key,
    input: byId(`voice-${key}`, HTMLInputElement),
  }));
  const examples = [
    ...section.querySelectorAll<HTMLInputElement>(
      'input[name="voice-example"]',
    ),
  ];

  function read(): PetVoice {
    const raw: Record<string, unknown> = { tone: tone.value };
    for (const { key, input } of dials) raw[key] = input.valueAsNumber;
    return cleanVoice(raw);
  }

  /** The ready-made voice that is picked: none, once one is tweaked. */
  function mark(voice: PetVoice): void {
    const match = VOICE_EXAMPLES.find((ex) => sameVoice(ex.voice, voice));
    for (const radio of examples) radio.checked = radio.value === match?.id;
  }

  function write(voice: PetVoice): void {
    tone.value = voice.tone;
    for (const { key, input } of dials) input.value = String(voice[key]);
    mark(voice);
  }

  function hear(another: boolean): void {
    const voice = read();
    mark(voice);
    sim.hearVoice(voice, another);
  }

  // A slider reports "change" when it is let go: one line per try, the
  // same line while tweaking, so the change is all there is to hear.
  section.addEventListener("change", (e) => {
    const target = e.target;
    if (target instanceof HTMLInputElement && target.type === "radio") {
      const ex = VOICE_EXAMPLES.find((x) => x.id === target.value);
      if (ex) write(ex.voice);
    }
    hear(false);
  });

  const hearIt = byId("voice-hear", HTMLButtonElement);
  hearIt.addEventListener("click", () => {
    if (!resting(hearIt)) hear(true);
  });

  for (const button of section.querySelectorAll<HTMLButtonElement>(
    "[data-voice-step]",
  )) {
    button.addEventListener("click", () => {
      const n = tone.options.length;
      const by = Number(button.dataset.voiceStep) || 1;
      tone.selectedIndex = (tone.selectedIndex + by + n) % n;
      hear(false);
    });
  }

  function show(s: SimSnapshot): void {
    const text = voiceStatus(s);
    if (status.textContent !== text) status.textContent = text;
    rest(hearIt, s.muted || s.voice === "off");
  }
  simStore.subscribe(show);
  show(simStore.getSnapshot());

  return {
    read,
    write,
    owns: (target) => target instanceof Node && section.contains(target),
  };
}

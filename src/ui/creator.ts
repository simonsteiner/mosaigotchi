// The character creator's wiring. On first launch it moves a pet in; from
// the lab's "Look and voice" it restyles the pet that lives here. Either way
// every change shows on the device at once: through the engine's adoption
// preview before anyone is home, on the living pet itself afterwards.

import type { Simulator } from "../app/simulator.ts";
import { lookKey } from "../app/lookTrial.ts";
import { EXAMPLES, NAME_MAX, randomLook, type Look } from "../engine/looks.ts";
import { PetState } from "../engine/types.ts";
import { randomVoice } from "../engine/voices.ts";
import { simStore, type SimSnapshot } from "../store/simStore.ts";
import { byId, rest, resting } from "./dom.ts";
import {
  readLook,
  showIdle,
  showValues,
  starterOf,
  writeLook,
} from "./lookForm.ts";
import { drawPortraits } from "./portrait.ts";
import { initVoiceForm } from "./voiceForm.ts";

/** What the rest of the page may ask of the creator. */
export interface Creator {
  /** Back to what a first launch shows, with the keyboard at its top. */
  reset(): void;
}

/** Suggested when the look is the owner's own mix: pet names, nothing else. */
const NAMES = [
  "MOCHI",
  "PIXEL",
  "NOODLE",
  "TOFU",
  "PEBBLE",
  "WAFFLE",
  "DOT",
  "NUGGET",
  "BISCUIT",
  "PUDDLE",
  "ZIGZAG",
  "COMET",
  "BUTTON",
  "FIZZ",
  "GIZMO",
  "TURNIP",
];

const COPY = {
  adopt: {
    title: "Who moves in?",
    lede: "Pick a starter or mix your own. The screen shows every change.",
    hint: `Up to ${NAME_MAX} letters or digits. The screen writes capitals.`,
    submit: "Move in",
  },
  edit: {
    title: "Look and voice",
    lede: "Try things on. Needs and mood stay as they are.",
    hint: `Up to ${NAME_MAX} letters or digits. Leave it empty to keep the name.`,
    submit: "Keep it like this",
  },
};

function pick<T>(list: readonly T[]): T | undefined {
  return list[Math.floor(Math.random() * list.length)];
}

export function initCreator(sim: Simulator, screen: HTMLElement): Creator {
  const form = byId("creator", HTMLFormElement);
  const title = byId("creator-title", HTMLElement);
  const lede = byId("creator-lede", HTMLElement);
  const name = byId("pet-name", HTMLInputElement);
  const hint = byId("pet-name-hint", HTMLElement);
  const error = byId("pet-name-error", HTMLElement);
  const line = byId("starter-line", HTMLElement);
  const submit = byId("creator-submit", HTMLButtonElement);
  const cancel = byId("creator-cancel", HTMLButtonElement);
  const change = byId("change-look", HTMLButtonElement);
  const starters = [
    ...form.querySelectorAll<HTMLInputElement>('input[name="starter"]'),
  ];
  const voice = initVoiceForm(sim);
  let editing = false;
  /** The name in the field is ours to replace until the owner types one. */
  let suggested = true;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  function setError(text: string): void {
    error.textContent = text;
    if (text) name.setAttribute("aria-invalid", "true");
    else name.removeAttribute("aria-invalid");
  }

  function setCopy(): void {
    const copy = editing ? COPY.edit : COPY.adopt;
    title.textContent = copy.title;
    lede.textContent = copy.lede;
    hint.textContent = copy.hint;
    submit.textContent = copy.submit;
    cancel.hidden = !editing;
  }

  /** Shows the look where it counts: on the device. */
  function preview(look: Look): void {
    if (editing) sim.tryLook(look);
    else sim.previewAdoption(name.value, look);
  }

  /**
   * Brings everything around the controls in step with `look`: the starter
   * that matches is the picked one (none, when the look is the owner's own
   * mix), and the readouts follow.
   */
  function reflect(look: Look): void {
    const match = starterOf(look);
    for (const radio of starters) radio.checked = radio.value === match?.id;
    line.textContent = match ? match.blurb : "Your own mix";
    if (!editing && suggested) {
      // A starter brings its name; a mix gets a pet name of its own, once.
      const borrowed = EXAMPLES.some((ex) => ex.name === name.value);
      if (match) name.value = match.name;
      else if (borrowed || name.value === "") name.value = pick(NAMES) ?? "";
    }
    showValues(form, look);
    // Which options make no difference takes a drawing for every option
    // of every field, about a hundred: after the frame, and once for a
    // burst of changes.
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => showIdle(form, look), 60);
  }

  /** After any change to the controls: the device shows the result. */
  function sync(): void {
    const look = readLook(form);
    reflect(look);
    preview(look);
  }

  function closeFolds(): void {
    for (const fold of form.querySelectorAll("details")) fold.open = false;
  }

  // ---- Portraits ----

  const frames = [...form.querySelectorAll<HTMLElement>(".starter-frame")];
  function portraits(): void {
    const room = frames[0]?.clientWidth ?? 0;
    if (room <= 0) return;
    const targets = frames.flatMap((frame) => {
      const canvas = frame.querySelector("canvas");
      const ex = EXAMPLES.find((e) => e.id === canvas?.dataset.portrait);
      return canvas && ex ? [{ canvas, look: ex.look }] : [];
    });
    drawPortraits(targets, room);
  }
  // Drawn in the next frame, once for a burst: a canvas resized inside the
  // observer's own callback could resize the frame it observes.
  let drawing = 0;
  function redraw(): void {
    if (drawing) return;
    drawing = requestAnimationFrame(() => {
      drawing = 0;
      portraits();
    });
  }
  // Also runs when the form first shows: hidden, a frame has no width.
  if (frames[0]) new ResizeObserver(redraw).observe(frames[0]);
  window.addEventListener("resize", redraw);

  // ---- Controls ----

  form.addEventListener("change", (e) => {
    const target = e.target;
    if (voice.owns(target)) return;
    if (target instanceof HTMLInputElement && target.name === "starter") {
      const ex = EXAMPLES.find((x) => x.id === target.value);
      if (ex) {
        writeLook(form, ex.look);
        voice.write(ex.voice);
      }
    }
    if (target !== name) sync();
  });

  for (const button of form.querySelectorAll<HTMLButtonElement>(
    ".step[data-for]",
  )) {
    button.addEventListener("click", () => {
      const select = form.elements.namedItem(button.dataset.for ?? "");
      if (!(select instanceof HTMLSelectElement)) return;
      const n = select.options.length;
      const by = Number(button.dataset.step) || 1;
      select.selectedIndex = (select.selectedIndex + by + n) % n;
      sync();
    });
  }

  byId("shuffle", HTMLButtonElement).addEventListener("click", () => {
    const seed = Math.floor(Math.random() * 0x100000000);
    writeLook(form, randomLook(seed));
    voice.write(randomVoice(seed));
    if (!editing && suggested) name.value = pick(NAMES) ?? "";
    sync();
  });

  name.addEventListener("input", () => {
    setError("");
    // Emptied, the field is ours to fill again with the next starter.
    suggested = !editing && name.value.trim() === "";
    if (!editing) preview(readLook(form));
  });

  // ---- Moving in, and changing the look of who lives here ----

  function close(keep: boolean): void {
    if (!editing) return;
    if (!keep) sim.dropLook();
    editing = false;
    suggested = true;
    delete document.body.dataset.creator;
    setError("");
    name.value = "";
    setCopy();
  }

  change.addEventListener("click", () => {
    if (resting(change)) return;
    editing = true;
    document.body.dataset.creator = "1";
    setCopy();
    setError("");
    suggested = false;
    name.value = simStore.getSnapshot().name;
    // A short form to start from, whatever was open the last time.
    closeFolds();
    writeLook(form, sim.look());
    voice.write(sim.petVoice());
    sync();
    // The panel just changed under the pointer: start reading at its top.
    title.focus();
  });

  function cancelEdit(): void {
    if (!editing) return;
    close(false);
    change.focus();
  }

  cancel.addEventListener("click", cancelEdit);

  // Escape leaves the try-on from anywhere on the page, as Cancel does.
  // Not from a select: there it closes the list of options.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !editing || e.defaultPrevented) return;
    if (e.target instanceof HTMLSelectElement) return;
    e.preventDefault();
    cancelEdit();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const look = readLook(form);
    const typed = name.value.trim();
    if (!editing && typed === "") {
      setError("Type a name first: the pet answers to it.");
      name.focus();
      return;
    }
    // The look being tried is the one on the device: every change to the
    // controls went there at once, and so did STYLE in the device's menu.
    const ok = editing
      ? sim.keepLook(typed, voice.read())
      : sim.adopt(typed, look, voice.read());
    if (!ok) {
      setError("Use letters or digits the screen can show.");
      name.focus();
      return;
    }
    setError("");
    name.value = "";
    suggested = true;
    if (editing) {
      close(true);
      change.focus();
    } else {
      // The pet is on the device now; that is where the keys should go.
      screen.focus();
    }
  });

  // The engine takes a preview only on its adoption screen, which follows
  // the boot card and a goodbye: show the form's choice once it is up.
  let before = simStore.getSnapshot().state;
  function follow(s: SimSnapshot): void {
    if (s.state === PetState.Adopt && before !== PetState.Adopt) {
      close(false);
      sync();
    }
    before = s.state;
    // Nobody to restyle: with nobody home, when the pet walks out while
    // it is trying things on, and on a dead screen, which shows no pet.
    // The same answer the lab's scenes get, so the two never disagree.
    const nobody = s.sceneBlock !== "";
    if (nobody && editing) {
      // The form leaves the page under the keyboard: the focus goes to
      // the button that opened it, which rests but stays.
      const inside = form.contains(document.activeElement);
      close(false);
      if (inside) change.focus();
    }
    rest(change, nobody);
    // The look on the device changed without the controls (STYLE in its
    // own menu): the controls follow, so both always show the same try.
    if (editing && s.look !== lookKey(readLook(form))) {
      const look = sim.look();
      writeLook(form, look);
      reflect(look);
    }
  }
  simStore.subscribe(follow);
  follow(simStore.getSnapshot());
  setCopy();
  sync();

  return {
    reset(): void {
      close(false);
      const first = EXAMPLES[0];
      if (first) {
        writeLook(form, first.look);
        voice.write(first.voice);
      }
      suggested = true;
      name.value = first?.name ?? "";
      setError("");
      closeFolds();
      sync();
      title.focus();
    },
  };
}

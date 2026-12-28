# Architecture

What each folder does and how a frame comes about. The words are defined in [GLOSSARY.md](../GLOSSARY.md).

## One tick

[`src/app/simulator.ts`](../src/app/simulator.ts) owns the model and runs the loop, 24 ticks a second:

1. It collects the touches and the sensor readings from `src/hal/` and steps the engine with them.
2. The engine changes the model and lists what the hardware should do (speak, play a sound, buzz, save). The simulator hands that to `src/hal/`.
3. The engine draws the model into a framebuffer, and `src/hal/` shows it on the canvas.
4. About five times a second, and at once when the state changes, the simulator publishes a snapshot to `src/store/`. The page's scripts follow that, so the page never re-renders per frame.

## The folders

- `src/engine/` is the pet: a pure state machine, the scripts with every line and its timing, the art, three bitmap fonts and a 32 colour palette, drawn into an 80 x 80 framebuffer. No DOM, no clock, no randomness of its own, so each module maps onto a C file for the firmware.
  - `parts/` holds the pet's art as ASCII, one character per pixel: heads, hair, headwear, faces, torsos, outfits, limbs, the wheelchair, the cat and the plant. `parts/heads.ts` and `parts/bodies.ts` are the registries that turn a look into a stack of parts; `looks.ts` has the table of fields the creator is generated from, and the starter pets. `voices.ts` is the same for how a pet sounds.
  - `draw/` composes a frame: `pet.ts` stacks a look into one sticker with a soft tinted edge, `closeup.ts` cuts the chest-up bust and the zoomed face, `stage.ts` and `scene.ts` lay out a state, `hud.ts` draws captions, meters and buttons, and `card.ts`, `prop.ts`, `play.ts`, `visit.ts`, `special.ts` and `extras.ts` draw the scenes that need more than a pet and a caption.
  - `activities/` holds what the pet does as one folder each (its lines, its rules, its picture) and the table the menu, the gag pool, the lab and the sheets read. The soup is the first; the rest still live in `dialogue.ts`, `gags.ts`, `modes.ts` and `draw/play.ts`.
  - `variety.ts` keeps the pet from repeating itself: it deals the rows of a script like cards, keeps a gag out for a while after it ran, stretches the wait between gags while nobody touches the device, and holds what the pet remembers (how often a state ran, the last slight).
  - `props.ts` and `emotes.ts` are everything that is not the pet; `font.ts` and `fontDisplay.ts` are the fonts.
- `src/hal/` is the hardware layer for the browser: the canvas that shows the framebuffer as lit pixels (a 5 px dot and a 1 px gap per cell, 480 px in all), touch gestures, the microphone, the motion sensor, sound, vibration, storage, the voice (`voice.ts` picks between speech and babble, `speech.ts` plays what the worker `speechWorker.ts` makes), and the exporter that writes the art out as an ESP-IDF ready C header.
- `src/store/` and `src/app/` hold the loop and the snapshot described above. `src/app/` also holds the rule for trying a look on (`lookTrial.ts`), which touches and lab scenes would do something right now (`controls.ts`), the text a screen reader hears for the screen (`caption.ts`), and the link preview picture, drawn from the engine's own frame when the site is built (`ogImage.ts`, served as `/og.png`).
- `src/components/`, `src/pages/` and `src/ui/` are the Astro shell and its scripts: the device, the creator, the lab drawer. `src/pages/changelog.astro` is the second page: it shows `CHANGELOG.md` and runs no script. `src/styles/` has its CSS, one file per part of the page.
- `public/` holds `_headers`, the response headers Pages sends, and `voice/`, the built speech engine with its data.
- `scripts/shot.ts` draws the contact sheets (`npm run shot`).
- `tools/voice/` builds what is in `public/voice/` from pinned sources.
- `tools/reel/` measures the reel. It is Python, and nothing in the site depends on it.

The copy lives in `src/engine/dialogue.ts` and `src/engine/gags.ts`, and in the `lines.ts` of an activity that has a folder of its own (`src/engine/activities/`). `src/engine/dialogue.test.ts` fails when a line does not fit the screen.

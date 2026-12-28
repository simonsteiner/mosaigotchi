# The engine

Rules for `src/engine/`: the state machine, the scripts, the drawing. The pet's parts have their own in `parts/AGENTS.md`; read it too before changing `looks.ts` or `palette.ts`. File names below are relative to this folder, unless they start with `src/`, `scripts/` or `docs/`.

## Portable to C

- **The model is plain data.** `PetModel` holds numbers, strings, booleans and small arrays, so it saves as JSON and ports to a C struct. No classes, no closures, no `Map` or `Set` in it.
- **Pacing numbers are in `tuning.ts`,** an activity's own in its `rules.ts`.

## States and scripts

- **A new state needs two things:** its id in `PetState` and its script in `dialogue.ts` or `gags.ts` (an activity's: in its `lines.ts`). A new gag also gets a weight in `tuning.ts`, an activity's gag in its row (`gag`).
- **A touch that only leads to another state is part of the script** (`on: { tap: PetState.HiccupCured }`), as a question is (`choice`); `acceptsOf` reads both from there.
- **A state that does more with a touch** also gets its rule in `modes.ts` and its row in `accepts.ts`. `accepts.test.ts` steps the real engine in every state and fails until the row is right.
- **A state that waits for input** (`ms: 0`, no `choice`) needs code that leaves it, and its name in the list in `dialogue.test.ts`.
- **A second question never has its harmful answer where the first had the one that led to it.** `SPACE_SURE` has STAY on the left, where `SPACE_ASK` has YES, so a double tap changes nothing. `scenes.test.ts` holds this.
- **Variants are rows of lines, one row per run.** A beat picks from the run's row with `{V0}` to `{V9}`; a cell can also name a prop (`prop: "{V0}"`) or a move by id, and then the word the caption shows is a cell of its own. Add a state whose variants look different to `EACH_VARIANT` in `scripts/shot.ts`.
- **A script never picks its own row; `variety.ts` does.** Variant rows are dealt like cards (a round deals every row but the one that closed the round before, so none plays twice in a row; 26 rows a script at most; the owner's takes open a round), a gag stays out for the next `GAG_MEMORY` gags, and each gag nobody answers with a touch stretches the wait before the next (`GAG_SLOW_STEP`, `GAG_SLOW_MAX`). So more rows on a gag is the cheap way to make it last.
- **The pet remembers, also in `variety.ts`.** A script with `specials` counts its runs (`runs` in the model) and plays a special row on the run it names (`run: 2` is the second mug) or once after a slight (`after` names a state marked `slight`); `forgives` starts a count over and settles the slight. Only what the owner was around for is counted or taken as a slight (`AROUND_UNTOUCHED`), and only a touch forgives. Every state marked `slight` needs an `after` row somewhere, or the pet never gets over it. `counts: "rock"` counts only the runs whose dealt row opens with that cell. All rows of one script, specials included, have the same columns.
- **A pet never moves in on a flat battery.** The adoption screen and `adopt` floor the battery at `START_BATTERY`; a dead screen wakes on the cable or on any charge (`battery.test.ts`).

## Voices

- **A pet's voice is not part of its look.** It is a `PetVoice` (`voices.ts`): one tone and four dials of 0 to 10. The creator's controls, `cleanVoice`, `randomVoice` and the save follow from `TONES` and `DIALS`.
- **A tone's `gain` is measured, not guessed:** the model's voices differ by some 12 dB. After changing a mix, compare its level with the others.
- **Each starter pet speaks with a ready-made voice in a tone of its own,** so a visitor never sounds like the pet it visits (`voices.test.ts`).
- **Labels say how a voice sounds,** never who it is for.

## Activities

- **An activity with code of its own is a folder of `activities/`** (`lines.ts`, `rules.ts`, `draw.ts`; `activities/soup/` is the model) and a row of `ACTIVITIES` in `activities/index.ts`, with its scripts also named in `activities/scripts.ts`. The menu, the gag pool, the lab and the sheets read the row.
- **Its memory is `m.scratch`,** a named constant per slot, never a new field in the model.
- **No file of a folder imports `index.ts`, `petFsm.ts`, `modes.ts` or `accepts.ts`.** A `tick` names the next state instead of entering it. `index.test.ts` holds this; `docs/activities.md` has the reasons.

## What fits the screen

- **A line has to fit.** The limits are at the top of `dialogue.ts`; `dialogue.test.ts` checks every script with the longest name. Run it after any copy change.
- **The caption owns the top of the screen, the sub the bottom.** Nothing of the pet and no particle shows in the caption's band; the sub's band covers the pet's feet. `standOf` in `draw/stage.ts` places a standing pet from the top of its picture, so a tall one loses its feet first, and the caption's band cuts off what is still too tall (`draw/caption.test.ts`).
- **A scene that answers a touch may open on a reaction card:** one word as `big` on the first beat, and `big: ""` on the beat at `REACTION_MS`, which starts the scene and sets the `tone` again. A scene the pet starts on its own gets none.
- **A card builds, a line every `CARD_LINE_MS`,** and has to stand whole for 800 ms before the next beat or the end of its scene. When `draw/card.test.ts` fails on a longer card, move the next beat later.
- **A sub that says what touch the pet waits for pulses:** `pulse: true` on its beat. A sub that `modes.ts` writes sets `stage.pulse` beside it.
- **Everything that blinks asks `pulseOn`** (`draw/hud.ts`). No draw code keeps a blink period of its own; the dead screen's slow blink is the one exception.
- **Nothing stands beside the idle pet but the meters,** and those only while they have something to say (`metersShow` in `draw/hud.ts`).

## Drawing

- **One small thing beside the head is an `ExtraId`** with a case in `drawExtras` (`draw/extras.ts`), put on stage by a beat's `extra` and taken away by `extra: "none"` or the end of the scene. No draw code asks which state it is to decide on one.
- **A visual effect is an `FxId`** with a period and a case in `emitOne` (`particles.ts`), started by a beat's `fx`. The pool is 48 particles and nothing is drawn when it is full, so count what an effect keeps in the air (`particles.test.ts` holds the rain to 40). Effects stay out of the caption's band.
- **Sprites are ASCII art**, one character per pixel, rows equally long; the legend is in `sprite.ts`. Props are in `props.ts`, floating emotes and meter icons in `emotes.ts`.
- **Only the 32 palette colours** (`palette.ts`).
- **Text only in characters all three fonts have** (`font.ts` has two, `fontDisplay.ts` the third); `font.test.ts` fails when one lacks a glyph.
- **Lettering is flat by default:** one colour per word, at most one shade band.
- **Lying down is not a drawing of its own.** `compose` in `draw/pet.ts` turns the standing body a quarter and keeps the head upright, on `LIE_FLOOR`. A wheelchair user stays in the chair.

# Mosaigotchi

A virtual pet in the "needy pocket partner" genre: a web simulator of a small square pixel device (ESP-Mosaico class, 480 x 480 AMOLED shown as an 80 x 80 grid), built so the pet logic ports to C. A static Astro site on Cloudflare Pages. `README.md` says how to play it and how it is laid out; `docs/art-direction.md` says why the art looks the way it does and what is still open.

## Commands

```bash
npm install  # install dependencies (Node 24) and the lefthook hooks
npm run dev  # astro dev, open http://localhost:4321
npm run build  # astro build into dist/
npm run preview  # wrangler pages dev dist: the built site as Pages serves it
npm run typecheck  # astro check, also the pre-push hook
npm test  # node --test over src/**/*.test.ts
node --experimental-strip-types --test src/engine/petFsm.test.ts  # run one test file
npm run lint  # oxlint and prettier --check, as in the pre-commit hook
npx rumdl check .  # Markdown lint, as CI runs it
npm run format  # prettier --write
npm run shot  # contact sheets into shots/: sheet-NN.png for every state, cast-NN.png for the starter pets
npm run shot -- FEED VISIT  # only these states; LOOKS for the cast only
```

## Conventions

### The engine stays portable

- **`src/engine/` is pure.** No DOM, no `window`, no `Date`, no `Math.random`, no timers, no imports from outside the folder. Time comes in as the tick's `dtMs`, randomness from `rng.ts` (its state is `seed` in the model), sensors as a `SensorFrame`, touches as `HardwareInputEvent`s. What the hardware should do goes out as `Effect`s.
- **Browser code lives in `src/hal/`.** A new sensor, sound or storage need gets a module there and a field or effect in `src/engine/types.ts`; the engine never reaches for it.
- **The model is plain data.** `PetModel` holds numbers, strings, booleans and small arrays, so it saves as JSON and ports to a C struct. No classes, no closures, no `Map` or `Set` in it.
- **No TypeScript enums, parameter properties or namespaces.** Node runs the tests by stripping types. A `const` object plus a union type stands in for an enum (`PetState` in `types.ts`).
- **Imports name the `.ts` file.**

### Copy and art

- **Every line the pet shows or says is in `dialogue.ts`, `gags.ts` or an activity's `lines.ts`**, as timed beats; pacing numbers are in `tuning.ts`, an activity's own in its `rules.ts`. Scene code never holds a string.
- **A line has to fit the screen.** `dialogue.test.ts` checks every script with the longest name (8 characters); run it after any copy change. The limits:
  - Caption: two lines of 12. A caption that opens with `{N}` shows the name as its own bold line, so the rest fits one line of 12.
  - Sub (the band under the pet): one line of 12. Choice label: 5, under a question of one line. Menu label: 8, in the display font, with an icon of at most 26 x 22.
  - Big card (`A|B`): `A` goes in the display font when every word has at most 8 characters, on four lines at most, with `B` under it on two lines of 12. A longer word drops the whole card to the caption font, six lines of 12 in all.
  - Reaction card: one word of at most 8.
  - Soup lines: one line of 12.
  - Speech bubble on a visit: words of at most 9, three lines of 9.
  - Lines a scene adds on its own are constants beside the scripts: `ADOPT_PROMPT` (12) in `dialogue.ts`, `HICCUP_LINE` (4, drawn as a sub) in `gags.ts`.
- **The caption owns the top of the screen, the sub the bottom.** A caption stands on a band cleared to black (two lines: rows 0 to 16); nothing of the pet and no particle shows in it. The sub stands on its own band of ten rows, which covers the pet's feet while it shows. `standOf` in `draw/stage.ts` places a standing pet from the top of its picture, right under a caption of two lines: up to 63 rows tall it stands whole, a taller one moves down until its shoes leave the screen (ground row 86 at most) and what is still too tall is cut by the band. `caption.test.ts` holds this; `docs/art-direction.md` has what it costs.
- **A new state needs two things:** its id in `PetState` and its script in `dialogue.ts` or `gags.ts` (an activity's state: in its `lines.ts`, see the activity rule below). A touch that only leads to another state is part of the script (`on: { tap: PetState.HiccupCured }`), as a question is (`choice`), and `acceptsOf` reads both from there. A state that does more with a touch also gets its rule in `modes.ts` and its row in `accepts.ts`; `accepts.test.ts` steps the real engine in every state and fails until the row is right. A new gag also gets a weight in `tuning.ts`, an activity in its row.
- **A scene that answers a touch may open on a reaction card:** one word as `big` on the first beat, and `big: ""` on the beat at `REACTION_MS` (`tuning.ts`), which starts the scene and sets the `tone` again, since a card and a caption share it. It is the beat between an answer and what it causes; a scene the pet starts on its own gets none.
- **A card builds, a line every `CARD_LINE_MS`,** from the moment its beat fires (`bigAt` on the stage). It has to stand whole for 800 ms before the next beat or the end of its scene: `card.test.ts` lays out every card with the longest name and fails on one that is too late, so a longer card may need a later beat.
- **A sub that says what touch the pet waits for pulses:** `pulse: true` on its beat, in a state that takes a tap or a rub (`pulse.test.ts`). The next sub stops it. A sub that `modes.ts` writes sets `stage.pulse` beside it.
- **Everything that blinks asks `pulseOn`** (`draw/hud.ts`): one cycle of `PULSE_MS`, lit for `PULSE_ON_MS`, on the view's clock. No draw code keeps a blink period of its own; the dead screen's slow blink is the one exception.
- **An activity with code of its own is a folder of `src/engine/activities/`** (`lines.ts`, `rules.ts`, `draw.ts`; the soup is the model) and a row of `ACTIVITIES` in `index.ts`, with its scripts also named in `scripts.ts`. The row brings its menu item, gag weight, lab button, tick, picture, demo for the sheets and the captions its tick writes; its memory is `m.scratch`, a named constant per slot. No file of a folder imports `index.ts`, `petFsm.ts`, `modes.ts` or `accepts.ts`: a `tick` names the next state. `index.test.ts` holds all of this; `docs/activities.md` has the reasons.
- **One small thing beside the head is an `ExtraId` with a case in `drawExtras`** (`draw/extras.ts`), put on stage by a beat's `extra` and taken away by `extra: "none"` or the end of the scene. It shows where the stage draws the pet whole, not over a scene's own picture, behind a card or in a close-up (`extras.test.ts`). No draw code asks which state it is to decide on one.
- **An effect is an `FxId` with a period and a case in `emitOne`** (`particles.ts`), started by a beat's `fx`. The pool is 48 particles and nothing is drawn when it is full, so an effect that fills the screen counts what it keeps in the air: `particles.test.ts` holds the rain to 40. Effects stay out of the caption's band, and one whose marks could overlap gives them places taken in turn.
- **Variants are rows of lines, one row per run.** A beat picks from the run's row with `{V0}` to `{V9}`. Its prop can come from the row too (`prop: "{V0}"`): every row then names a sprite of `props.ts`. A row can also name what the scene does, by id: the trick's first cell is a move of `TRICK_MOVES` in `draw/play.ts`, and the word the caption shows for it is a cell of its own. `npm run shot` gives the gift, the visit and the trick a row of frames per variant (`EACH_VARIANT` in `scripts/shot.ts`).
- **A second question never has its harmful answer where the first had the one that led to it.** `SPACE_SURE` has STAY on the left, where `SPACE_ASK` has YES: the second tap of a double tap changes nothing. `scenes.test.ts` holds this for every choice that leads to another.
- **Sprites are ASCII art**, one character per pixel; the legend is in `sprite.ts`. The pet's parts are in `src/engine/parts/`, props in `props.ts`, floating emotes and meter icons in `emotes.ts`. Rows of one sprite must be equally long.
- **Only the 32 palette colours** (`palette.ts`). A part never names a look's colour: it uses a slot (skin, hair, top, legs, accent, gear), each with three letters for rim light, flat fill and shade band, plus the look's line, blush and iris codes and the Shade code that darkens what is under it.
- **Text only in characters all three fonts have:** 5 x 7 (captions) and 3 x 5 in `font.ts`, 8 x 12 display in `fontDisplay.ts`. `font.test.ts` fails when one font lacks a glyph.
- **Lettering is flat by default:** one colour per word, at most one shade band.
- **A spiritual successor of the reel.** The reel that started the genre is the reference: its kinds of activity, the premises of its gags, its devices, layouts and pacing (`docs/reel-gaps.md` has the list, `tools/reel/NOTES.md` what was measured). The name, the cast, the lines and the drawings are our own, and the reel's footage stays out of the repo. `docs/art-direction.md` has more.

### The pet's parts

- **A look is a row of option ids** (`Look` in `types.ts`); `LOOK_FIELDS` in `looks.ts` is the table of every field and its options. The creator form, `cleanLook`, `randomLook` and the save format are all generated from that table.
- **To add a part** (a hair style, a hat, an outfit): draw it in an ASCII module of `src/engine/parts/` and give it an entry (id and label) in the table of `parts/heads.ts` (head side) or `parts/bodies.ts` (body side). Nothing else: the form shows it, a saved look keeps it. A part's constant name is unique across all modules.
- **To add an art module:** also list it in `PART_MODULES` in `src/hal/artIndex.ts`. `cExporter.test.ts` fails with the file's name until it is there.
- **To add a colour option:** add a ramp to `SKIN`, `HAIR_COLORS`, `COLORS` or `IRIS` in `palette.ts`, built from the 32 colours.
- **To add a whole field:** add it to `Look` in `types.ts`, to `LOOK_FIELDS` through its registry, and to `BASE` in `looks.ts`. A save made before the field existed loads with the default, through `cleanLook`.
- **Every part combines with every other, on every species and build.** `pet.test.ts` draws random looks in every pose; `bodies.test.ts` draws every body in every pose and frame. A new head part is checked against the hats and the hearing devices by looking at a sheet.
- **Nothing is gender coded.** No option, label or colour says who a part is for (`looks.test.ts` checks the labels). Starter pets have pet names, and their blurbs are about habits, never about how a group looks.
- **Lying down is not a drawing of its own.** `compose` in `draw/pet.ts` turns the standing body a quarter and puts the head upright at its shoulders, face to the viewer, on `LIE_FLOOR`, which is clear of the sub band. A wheelchair user stays in the chair.
- **Derived parts are not drawn twice.** `parts/bodyOps.ts` mirrors, moves, recolours and re-cuts drawn parts when `bodies.ts` loads. `sprites.h` exports only the drawn parts, so the firmware ports those four transforms.
- **The sticker edge is a pale tint of the look** (`PALE` in `palette.ts`, picked in `paintOf`), never white, and is dropped in the close-up.
- **Look at what you draw.** ASCII cannot be judged as ASCII: run `npm run shot` and open the PNGs, at sheet size and at device size (480 px a screen). Throwaway render scripts go under `experiments/` (git-ignored).

### The page

- **A control that would do nothing right now says so.** The engine swallows a touch during a scripted scene, on the adoption screen and on a dead screen. `acceptsOf` in `engine/accepts.ts` says what the pet takes, `app/controls.ts` turns it into the snapshot's `accepts` and, for the lab's scenes and Change look, `sceneBlock` (`publish` in `app/simulator.ts` writes both), and the page shows the rest as resting: `aria-disabled="true"`, never `disabled`, so the focus stays where it is while scenes come and go (`rest` and `resting` in `ui/dom.ts`). A handler that would act on its own (the port, Change look, the lab's sensor buttons) returns early while its control rests; a hand's press still goes to the engine, which swallows it, and a scene's to `canTrigger`. That goes for every control that comes back: the port with nobody home and the lab's sensor buttons while the browser asks, too. A sensor's ask never rejects (`enable` in `hal/mic.ts` and `hal/motion.ts` answers false and closes what it opened), and the lab counts a throw as a no (`answer` in `ui/lab.ts`), so a button that rests while it asks comes back as soon as the ask settles. A resting control gives up its fill and keeps its edge. A dead screen gets a line that says what wakes it (`DEAD_LINE` in `app/caption.ts`, shown under the hands, or beside the device in a low window, and spoken), and the port lights up, since a low window has the hands below its edge.
- **A click is a press of a few milliseconds.** A held stand-in (Pat, Shake, Blow, the P, S and B keys) counts from the shortest click: `hal/holds.ts` sends one rub at once and keeps a shake on for as long as the engine needs to believe it, and a click that comes with no pointer and no key (assistive technology) is such a press. A stand-in is held while its key or its hand is. The keys work wherever the focus is, except where a letter types (`typesText`), and a key is let go by its physical key (`createKeyHolds`). A press of Shake or Blow that begins where the pet takes none gets no minimum (`askTakes`): a click at a resting Shake does not last into the next scene, and a hand that stays down counts from there, like a shake of the device.
- **A pet never moves in on a flat battery.** The adoption screen and `adopt` floor the battery at `START_BATTERY`; a dead screen wakes on the cable or on any charge. On a low battery the pet begs after `BATTERY_NAG_PAUSE_MS` of idling, at every speed of the lab's clock (no gag starts meanwhile), and still takes every touch.
- **An option that changes nothing on the look is marked, not removed.** `idleOptions` in `ui/lookForm.ts` finds them by drawing; the field, the option and the fold each say it.
- **CSS picks the panel beside the device** from three attributes on `body`: `data-adopted`, `data-lab` and `data-creator` (the list is at the end of `bench.css`). Scripts set the attributes and never an element's `display`. `ui/main.ts` scrolls a newly shown panel to its top.
- **The device sizes itself and never measures the result back.** `snapDevice` in `hal/display.ts` takes the width CSS wishes for (`.device-slot`) and the bezel's share (`--bezel` in `device.css`) and writes `--device-w`, so a screen pixel is a whole number of device pixels. A second run with nothing changed must write nothing: measuring the screen back off the page made a ResizeObserver loop.
- **The panel is beside the device or below it, and `bench.css` holds the one query for "beside";** what it does not match is stacked, and nothing needs a query for that. A low window that is wide enough (a phone on its side) is "beside": stacked, the device would scroll away from the controls that change it. Stacked and at least 30rem high, the device sticks to the top, compact (`bench.css` and `device.css` share that query). The queries meet at whole pixels: between 29.99rem and 30rem of height a window is neither beside nor sticky. What depends on room asks its own box, not the window: the hands strip is a size container.
- **Beside the device in a low window, the dead line stands beside the device too.** Under 32rem of height the hands strip can be under the window's edge, so `bench.css` takes the strip's line away there (inside the query for "beside") and shows one of two more copies in the markup, class `dead-note`: at the lab's foot when the lab is open (it sticks to the panel's bottom like the creator's button row; its look is in `lab.css`), else as a label on the mat to the right of the device, which stays in the window while the page scrolls (whole from 21.5rem of height; in a lower window the end of the scroll cuts its top). Either lies over what is there already and takes no room of its own: the line moves neither the device nor the strip nor the lab's rows when the battery runs out. The one exception is a control in use that the lab's line would cover (the focused one, or the one under a pointer that is down): `ui/labFoot.ts` scrolls the panel until it is clear, and does the same for a tall field the keyboard reaches. `ui/hands.ts` unhides the strip's line and `ui/main.ts` the two copies, and CSS shows one of the three, so a screen reader finds the line once, besides hearing it from the live region. A stacked window has no such copy, whether it is narrower than 40rem or, up to 56.24rem wide, between 30rem and 32rem high: there the line stays in the strip, where it can be under the edge, and the lit port is what shows.
- **What has to fit the window takes `--chrome-h` off `100dvh`** (`global.css`): the header, the bench's padding and the credit, which is two lines on a narrower page. A window too low for the credit takes `--top-h` off instead (the header and a margin). A new line in the header changes both numbers, one in the footer the first.
- **Look at a phone layout with touch emulated.** The `(pointer: coarse)` rules (chip and button sizes, the hint without keys) do not apply in a narrow desktop window.
- **A control's edge has 3:1 against what is around it:** `--control-line` on a panel, `--paper-faint` on the mat.

### Files and tooling

- **A file stays under 5,000 tokens** (about 20,000 bytes); the pre-commit hook blocks a bigger one. Split along a seam instead of trimming comments.
- **No em or en dashes** in any file; the hook blocks them. Use the punctuation the sentence needs.
- **The stack is fixed:** Astro static output, plain TypeScript in the browser (no UI framework), oxlint and prettier, `node --test`, lefthook, npm.
- **Cloudflare Pages through Wrangler only.** Deploy with `wrangler pages deploy` (CI does it, `npm run deploy` by hand). Never run `wrangler deploy`, and never a `cf` command that sets up, builds or deploys: they turn the project into a Worker.
- **The reel tools stand apart from the stack.** `tools/reel/` is Python (OpenCV) and ffmpeg, run through `tools/reel/run.sh`; nothing in the site or the engine depends on it. The footage and every picture made from it go to `experiments/reel/` and are never committed; what we measured is: the shot list, the crop boxes and the marked corners (`shots.tsv`, `crops.tsv`, `outline/`).
- **Two licences.** Code is MIT (`LICENSE`); art, writing and tunes are CC BY-NC-SA 4.0 (`LICENSE-ART.md`), which covers the ASCII art modules, the scripts in `dialogue.ts`, `gags.ts` and every `lines.ts`, and the melodies. The page's footer and the README say the same; change all three together.
- **Tests sit beside the code** as `*.test.ts` and use `node:test` with `node:assert/strict`. Engine tests step the real state machine at `TICK_MS`; they do not mock it. `engine/testKit.ts` has what they share: a pet in a state, a run of ticks and the touches a hand makes.
- **A public repo names no private one.** Refer to another project of the owner's as "our reference project".

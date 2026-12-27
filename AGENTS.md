# Mosaigotchi

A clingy virtual pet for the ESP-Mosaico, a small square gadget with a 480 x 480 screen drawn as an 80 x 80 pixel matrix. This repo is its web simulator: a static Astro page on Cloudflare Pages, built so the pet ports to C. `src/engine/` is the pet (state machine, scripts, art, renderer); `src/app/simulator.ts` ticks it 24 times a second, passes sensor readings and touches in from the browser drivers in `src/hal/` and the engine's requests back out to them, and publishes a snapshot through `src/store/` that the page's scripts in `src/ui/` read.

Mosaigotchi is a spiritual successor of the reel, a short video of another creator's virtual pet; that reel is the reference for what our pet does and how fast. Domain terms are in `GLOSSARY.md`.

## Commands

```bash
npm install  # install dependencies (Node 24) and the lefthook hooks
npm run dev  # astro dev, open http://localhost:4321
npm run build  # astro build into dist/
npm run preview  # wrangler pages dev dist: the built site as Pages serves it
npm run typecheck  # astro check, also the pre-push hook
npm test  # node --test over src/**/*.test.ts
node --experimental-strip-types --test src/engine/petFsm.test.ts  # run one test file
npm run lint  # oxlint and prettier --check, as CI runs it
npx rumdl check .  # Markdown lint, as CI runs it
npm run format  # prettier --write
npm run shot  # contact sheets into shots/: sheet-NN.png for every state, cast-NN.png for the starter pets
npm run shot -- FEED VISIT  # only these states; LOOKS for the cast only
```

## Conventions

### Where code goes

- **`src/engine/` is pure.** No DOM, no `window`, no `Date`, no `Math.random`, no timers, no imports from outside the folder. Time comes in as the tick's `dtMs`, randomness from `rng.ts`, sensors as a `SensorFrame`, touches as `HardwareInputEvent`s; what the hardware should do goes out as `Effect`s.
- **Browser code lives in `src/hal/`.** A new sensor, sound or storage need gets a module there and a field or effect in `src/engine/types.ts`; the engine never reaches for it.
- **Every line the pet shows or says is in `dialogue.ts`, `gags.ts` or an activity's `lines.ts`** (`src/engine/`). Code that draws or ticks never holds a string.

### TypeScript and tests

- **No TypeScript enums, parameter properties or namespaces.** Node runs the tests by stripping types. A `const` object plus a union type stands in for an enum (`PetState` in `src/engine/types.ts`).
- **Imports name the `.ts` file.**
- **Tests sit beside the code** as `*.test.ts` and use `node:test` with `node:assert/strict`. Engine tests step the real state machine at `TICK_MS` and never mock it; `src/engine/testKit.ts` has the shared helpers.

### The changelog

- **A change an owner can see, hear or do gets a line in `CHANGELOG.md`, in the same PR.** The site shows that file at `/changelog/`. Refactors, tests, docs and tools get none.
- **Write it for an owner, not from the commit:** what is different on the page or the device, with no file names or code words.
- **Newest day first, a plain list under each:** `## 27 December 2026`, the day the change is merged, in Central European time (GitHub and `git log` on `main` show UTC). Every merge to `main` goes live, so there are no version numbers. A second change on the same day goes on top of that day's list. No links to files in the repo: they would break on the site.

## Hard constraints

- **The stack is fixed:** Astro static output, plain TypeScript in the browser (no UI framework), oxlint and prettier, `node --test`, lefthook, npm.
- **No server and no accounts.** The pet lives in the browser or on the device, and nothing about it, its lines or what its owner enters is sent anywhere. The one thing that is reported is basic usage: Cloudflare Web Analytics counts page views and load times (`docs/deployment.md`). That is why the pet speaks with an engine of our own and never with the browser's `speechSynthesis`, which can send a line to a server without saying so.
- **No real punishment.** The pet nags and sulks, but neglect never kills it or makes it ill, and it leaves only when its owner sends it away.
- **No jokes about people.** A line is about the pet's habits and neediness, never about how a person or a group looks.
- **No ads, purchases or unlocks.** Every part and activity is there from the start.
- **Cloudflare Pages through Wrangler only.** Deploy with `wrangler pages deploy` (CI does it, `npm run deploy` by hand). Never run `wrangler deploy`, and never a `cf` command that sets up, builds or deploys: they turn the project into a Worker.
- **The reel's footage never enters the repo.** Neither do pictures made from it: `tools/reel/` writes them to `experiments/reel/`. Only what was measured is committed. The site and the engine never depend on these tools.
- **We write our own lines and draw our own art.** A gag may share its premise with the reel; name, cast, lines and drawings are ours.
- **A public repo names no private one.** Refer to another project of the maintainer's as "our reference project".

## Gotchas

- **The pre-commit hook blocks a file over 5,000 tokens** (about 20,000 bytes) and any em or en dash; CI checks neither. Split a file along a seam instead of trimming comments.
- **Pixel art cannot be judged as ASCII.** After changing a drawing or a scene, run `npm run shot` and open the PNGs, at sheet size and at device size (480 px a screen). Throwaway render scripts go under `experiments/` (git-ignored).
- **The licence is stated in four places:** `README.md`, the simulator's footer (`src/pages/index.astro`), `LICENSE-ART.md` and `package.json`. Code is MIT; art, lines and tunes are CC BY-NC-SA 4.0; the speech engine in `public/voice/` is not ours and is Apache-2.0. Change all four together.
- **The files in `public/voice/` are built, never edited.** Browsers keep them for a year, so a change goes into a folder with a new number (`tools/voice/README.md`).

## Docs

Folder rules load by themselves only in some tools, and only for files in that folder. Some also cover files elsewhere, named here, so read the one for what you change:

- `src/engine/AGENTS.md`: states, scripts, activities, what fits the screen, effects.
- `src/engine/parts/AGENTS.md`, also for `looks.ts` and `palette.ts` in `src/engine/`: drawing a part, adding an option or a field to a look, the starter pets.
- `src/hal/AGENTS.md`, also for the held buttons in `src/ui/hands.ts`: sensors, held keys and buttons, the device's size.
- `src/ui/AGENTS.md`, also for `src/app/` and `src/components/`: controls that rest, panels, the line for a dead screen.
- `src/styles/AGENTS.md`, also for `src/pages/`: the page's layout queries, sizes and contrast.

The rest:

- `CHANGELOG.md`: what changed for owners, by day; the rules for it are above.
- `docs/art-direction.md`: the look of the pet and of the page, and what is still open; read before drawing or changing a screen.
- `docs/architecture.md`: what each folder and module does; read when you don't know where something lives.
- `docs/activities.md`: the design for adding activities, and which steps are built; read before adding one.
- `docs/reel-gaps.md`: what we take from the reel and the plan for the rest; read before planning a feature. The measurements are in `tools/reel/NOTES.md`.
- `docs/setup.md`: optional tools, git hooks.
- `docs/deployment.md`: how the site goes live.
- `docs/voice-research.md`: why the pet speaks with this engine; read before replacing it. Building it is in `tools/voice/README.md`.
- `tools/reel/README.md`: the Python tools that measure the reel.

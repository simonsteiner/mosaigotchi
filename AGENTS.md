# Mosaigotchi

A virtual pet in the "needy pocket partner" genre: a web simulator of a 48 x 48 pixel matrix device (ESP-Mosaico class), built so the pet logic ports to C. A static Astro site on Cloudflare Pages. `README.md` says how to play it and how it is laid out.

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
npm run shot  # contact sheets of the scenes into shots/, to look at the pixel art
```

## Conventions

### The engine stays portable

- **`src/engine/` is pure.** No DOM, no `window`, no `Date`, no `Math.random`, no timers, no imports from outside the folder. Time comes in as the tick's `dtMs`, randomness from `rng.ts` (its state is `seed` in the model), sensors as a `SensorFrame`, touches as `HardwareInputEvent`s. What the hardware should do goes out as `Effect`s.
- **Browser code lives in `src/hal/`.** A new sensor, sound or storage need gets a module there and a field or effect in `src/engine/types.ts`; the engine never reaches for it.
- **The model is plain data.** `PetModel` holds numbers, strings, booleans and small arrays, so it saves as JSON and ports to a C struct. No classes, no closures, no `Map` or `Set` in it.
- **No TypeScript enums, parameter properties or namespaces.** Node runs the tests by stripping types. A `const` object plus a union type stands in for an enum (`PetState` in `types.ts`).
- **Imports name the `.ts` file.**

### Copy and art

- **Every line the pet shows or says is in `dialogue.ts` or `gags.ts`**, as timed beats; pacing numbers are in `tuning.ts`. Scene code never holds a string.
- **A line has to fit the screen.** What follows `{N}` in a caption fits one line of 12 characters, a sub is at most 12, a choice label at most 5, a word on a big card at most 8. `dialogue.test.ts` checks every script with the longest name; run it after any copy change.
- **A new state needs three things:** its id in `PetState`, its script in `dialogue.ts` or `gags.ts`, and, when it waits for input (`ms: 0`), the rule that leaves it in `modes.ts`. A new gag also gets a weight in `tuning.ts`.
- **Sprites are ASCII art** in `sprites.ts` (the pet's parts) and `props.ts` (everything else), one character per pixel; the legend is in `sprite.ts`. Rows of one sprite must be equally long.
- **Only the 16 palette colours.** Text only in characters both fonts have (`font.ts`).
- **The content stays original.** The genre was inspired by a reel; its character, look, name and jokes are not ours to copy. Write new gags, draw new sprites.

### Files and tooling

- **A file stays under 5,000 tokens** (about 20,000 bytes); the pre-commit hook blocks a bigger one. Split along a seam instead of trimming comments.
- **No em or en dashes** in any file; the hook blocks them. Use the punctuation the sentence needs.
- **The stack is fixed:** Astro static output, plain TypeScript in the browser (no UI framework), oxlint and prettier, `node --test`, lefthook, npm.
- **Cloudflare Pages through Wrangler only.** Deploy with `wrangler pages deploy` (CI does it, `npm run deploy` by hand). Never run `wrangler deploy`, and never a `cf` command that sets up, builds or deploys: they turn the project into a Worker.
- **Tests sit beside the code** as `*.test.ts` and use `node:test` with `node:assert/strict`. Engine tests step the real state machine at `TICK_MS`; they do not mock it.
- **A public repo names no private one.** Refer to another project of the owner's as "our reference project".

# Mosaigotchi

A clingy pocket partner for the ESP-Mosaico: a virtual pet you name, feed and put up with, drawn on a chunky pixel matrix. This repo is its web simulator and concept prototype.

The device is a small square gadget: a matte black shell, a 480 x 480 AMOLED touch screen, a microphone, a motion sensor, a USB-C port. On first launch you name the pet and build its look in the creator, and it moves in. It gets hungry, wants pats, tells jokes it wrote itself, cooks soup that you have to blow on, and nags you when the battery runs low.

## Credit

Inspired by BoyfriendGotchi, the virtual pet the Swiss comedian Patrick Karpiczenko ([@karpiczenko](https://www.instagram.com/karpiczenko/) on Instagram) built of himself as a Christmas gift, shown in [this reel](https://www.instagram.com/p/DhUnxnbOjwJ/). Mosaigotchi is meant as a spiritual successor: it takes the idea of a needy partner living on a pixel gadget, the kinds of things such a pet does and the pace it does them at. Its name, characters, art and every line are its own.

## Run it

Node 24 or newer.

```bash
npm install        # dependencies and the git hooks
npm run dev        # the simulator on http://localhost:4321
npm test           # the engine tests (node --test)
npm run typecheck  # astro check
npm run lint       # oxlint and prettier --check
npm run build      # the static site, into dist/
npm run shot       # contact sheets of every scene and the starter pets, into shots/
```

## Play

| You do | On the page | The pet |
|---|---|---|
| Tap the screen | Click, or Enter on the focused screen | Gets booped; in a menu or a choice, picks |
| Swipe | Drag sideways, or the arrow keys | Opens the menu: feed, joke, soup, visit, style, space |
| Rub its head | Drag back and forth over the head, or stroke it slowly, or hold P, or the Pat button | Gets pats |
| Shake the device | Hold S, or the Shake button | Tumbles, then sees stars |
| Blow at the microphone | Hold B, or the Blow button | Cools the soup |
| Plug in USB-C | The cable under the device | Stops complaining about the battery |

Left alone, the pet starts things on its own. The lab (the Lab button, or a link ending in `#lab`) starts any scene on demand, sets the three needs and the battery, speeds time up (1x, 10x, 60x), takes your own inside jokes for the "has a take" gag, switches the real microphone and motion sensor on, and downloads `sprites.h`.

## Make your pet

The creator opens on first launch and again from the lab's "Change look". Every change shows on the device at once. (STYLE in the device's own menu is smaller: it puts the pet in the next colour of top.)

- **Ten starter pets** to take as they are or to start from: eight humans, a cat and a plant, between them six skin tones, locs, puffs, braids, a buzz cut, a hijab, a turban, a kippah, a beanie, glasses, a hearing aid, a cochlear implant, a wheelchair, a prosthetic leg and four builds.
- **Mix your own:** species, six skin tones, 12 hair styles in 12 colours, facial hair, four eye shapes, seven iris colours, skin marks, seven kinds of headwear, glasses, hearing devices, earrings, four builds, seven outfits, three kinds of leg wear, and a wheelchair or a prosthesis. Every part goes with every other, on every species. An option that changes nothing on the look as it stands is marked, and so is a field when none of its options does (a hat colour without a hat): a colour dims, a choice gets a dashed edge, and each closed section says how many of its fields are not seen.
- **Shuffle** rolls a random look.

No option is tied to a gender, and no label says who a part is for.

## How it is built

- `src/engine/` is the pet: a pure state machine, the scripts with every line and its timing, the art, three bitmap fonts and a 32 colour palette, drawn into an 80 x 80 framebuffer. No DOM, no clock, no randomness of its own, so each module maps onto a C file for the firmware.
  - `parts/` holds the pet's art as ASCII, one character per pixel: heads, hair, headwear, faces, torsos, outfits, limbs, the wheelchair, the cat and the plant. `parts/heads.ts` and `parts/bodies.ts` are the registries that turn a look into a stack of parts; `looks.ts` has the table of fields the creator is generated from, and the starter pets.
  - `draw/` composes a frame: `pet.ts` stacks a look into one sticker with a soft tinted edge, `closeup.ts` cuts the chest-up bust and the zoomed face, `stage.ts` and `scene.ts` lay out a state, `hud.ts` draws captions, meters and buttons, and `card.ts`, `prop.ts`, `play.ts`, `visit.ts`, `special.ts` and `extras.ts` draw the scenes that need more than a pet and a caption.
  - `activities/` holds what the pet does as one folder each (its lines, its rules, its picture) and the table the menu, the gag pool, the lab and the sheets read. The soup is the first; the rest still live in `dialogue.ts`, `gags.ts`, `modes.ts` and `draw/play.ts`.
  - `props.ts` and `emotes.ts` are everything that is not the pet; `font.ts` and `fontDisplay.ts` are the fonts.
- `src/hal/` is the hardware layer for the browser: the canvas that shows the framebuffer as lit pixels (a 5 px dot and a 1 px gap per cell, 480 px in all), touch gestures, the microphone, the motion sensor, sound, speech, vibration, storage, and the exporter that writes the art out as an ESP-IDF ready C header.
- `src/store/` and `src/app/` run the 24 ticks a second loop and publish a snapshot the page reads, so the page never re-renders per frame. `src/app/` also holds the rule for trying a look on (`lookTrial.ts`), which touches and lab scenes would do something right now (`controls.ts`), the text a screen reader hears for the screen (`caption.ts`), and the link preview picture, drawn from the engine's own frame when the site is built (`ogImage.ts`, served as `/og.png`).
- `src/components/`, `src/pages/` and `src/ui/` are the Astro shell and its scripts: the device, the creator, the lab drawer.

The copy lives in `src/engine/dialogue.ts` and `src/engine/gags.ts`, and in the `lines.ts` of an activity that has a folder of its own (`src/engine/activities/`). `src/engine/dialogue.test.ts` fails when a line does not fit the screen.

Why the art looks the way it does, which directions were tried, and what is still open: [docs/art-direction.md](docs/art-direction.md). What the reel has that we do not yet, and the plan for it: [docs/reel-gaps.md](docs/reel-gaps.md), with the engine design in [docs/activities.md](docs/activities.md). The tools that cut the device out of the reel and read its timings: [tools/reel/](tools/reel/README.md). How to add a part, an option or a line: [AGENTS.md](AGENTS.md).

## Deploy

The site is static and goes to Cloudflare Pages through Wrangler. Create the Pages project once:

```bash
npx wrangler pages project create mosaigotchi --production-branch main --force
```

After that `.github/workflows/deploy.yml` deploys every commit on `main` that passed `ci`, once it is switched on: it needs two repository secrets, `CLOUDFLARE_API_TOKEN` (Account: Cloudflare Pages edit) and `CLOUDFLARE_ACCOUNT_ID`, and the repository variable `DEPLOY` set to `on`. Until then the deploy job is skipped. `npm run deploy` does the same by hand.

There is no `public/_redirects`: the site is one page, so it needs no single page app fallback, and Pages rejects the usual `/* /index.html 200` rule as an infinite loop.

## Git hooks

`npm install` sets up [lefthook](https://github.com/evilmartians/lefthook) (`lefthook.yml`).

- On commit, over the staged files: prettier and rumdl fix what they can, then a 5,000 token budget per file, a check for em and en dashes, oxlint, and the tests.
- On push: `npm run typecheck`.

Skip them once, in an emergency, with `LEFTHOOK=0 git commit ...`.

## Licence

Two licences, by kind of content:

- **Code:** [MIT](LICENSE).
- **Art, writing and tunes:** [CC BY-NC-SA 4.0](LICENSE-ART.md). That is the pixel art of the characters and props, every line the pet shows or says, and the melodies. Reuse it non-commercially, share what you make under the same licence, and credit it to "Mosaigotchi" with a link to this repository.

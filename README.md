# Mosaigotchi

A clingy pocket partner for the ESP-Mosaico: a virtual pet you name, feed and put up with, drawn on a chunky pixel matrix. This repo is its web simulator and concept prototype.

The device is a small square gadget: a matte black shell, a 480 x 480 AMOLED touch screen, a microphone, a motion sensor, a USB-C port. You name the pet on first launch, pick a look, and it moves in. It gets hungry, wants pats, tells jokes it wrote itself, cooks soup that you have to blow on, and nags you when the battery runs low.

## Credit

Inspired by BoyfriendGotchi, the virtual pet the Swiss comedian Patrick Karpiczenko ([@karpiczenko](https://www.instagram.com/karpiczenko/) on Instagram) built of himself as a Christmas gift, shown in [this reel](https://www.instagram.com/p/DhUnxnbOjwJ/). Mosaigotchi borrows the idea of a needy partner living on a pixel gadget; its characters, art and jokes are its own.

## Run it

Node 24 or newer.

```bash
npm install        # dependencies and the git hooks
npm run dev        # the simulator on http://localhost:4321
npm test           # the engine tests (node --test)
npm run typecheck  # astro check
npm run lint       # oxlint and prettier --check
npm run build      # the static site, into dist/
npm run shot       # contact sheets of the scenes, into shots/
```

## Play

| You do | On the page | The pet |
|---|---|---|
| Tap the screen | Click, or Enter on the focused screen | Gets booped; in a menu or a choice, picks |
| Swipe | Drag sideways, or the arrow keys | Opens the menu: feed, joke, soup, visit, space |
| Rub the top third | Drag back and forth across the top | Gets pats |
| Shake the device | Hold S, or the Shake button | Tumbles, then sees stars |
| Blow at the microphone | Hold B, or the Blow button | Cools the soup |
| Plug in USB-C | The cable under the device | Stops complaining about the battery |

Left alone, the pet starts things on its own. The lab drawer starts any scene on demand, sets the three needs and the battery, speeds time up (1x, 10x, 60x), takes your own inside jokes for the "has a take" gag, switches the real microphone and motion sensor on, and downloads `sprites.h`.

## How it is built

- `src/engine/` is the pet: a pure state machine, the scripts with every line and its timing, the sprites, two bitmap fonts and a 16 colour palette, drawn into a 48 x 48 framebuffer. No DOM, no clock, no randomness of its own, so each module maps onto a C file for the firmware.
- `src/hal/` is the hardware layer for the browser: the canvas that shows the framebuffer as lit pixels, touch gestures, the microphone, the motion sensor, sound, speech, vibration, storage, and the exporter that writes the art out as an ESP-IDF ready C header.
- `src/store/` and `src/app/` run the 24 ticks a second loop and publish a snapshot the page reads, so the page never re-renders per frame.
- `src/components/` and `src/pages/` are the Astro shell: the device, the adoption form, the lab drawer.

The copy lives in `src/engine/dialogue.ts` and `src/engine/gags.ts`. `src/engine/dialogue.test.ts` fails when a line does not fit the screen.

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

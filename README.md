# Mosaigotchi

A clingy pocket partner for the ESP-Mosaico: a virtual pet you name, feed and put up with, drawn on a chunky pixel matrix. This repo is its web simulator and concept prototype.

The device is a small square gadget: a matte black shell, a 480 x 480 AMOLED touch screen, a microphone, a motion sensor, a USB-C port. On first launch you name the pet and build its look in the creator, and it moves in. It gets hungry, wants pats, tells jokes it wrote itself, cooks soup that you have to blow on, and nags you when the battery runs low.

## Credit

Inspired by BoyfriendGotchi, the virtual pet the Swiss comedian Patrick Karpiczenko ([@karpiczenko](https://www.instagram.com/karpiczenko/) on Instagram) built of himself as a Christmas gift, shown in [this reel](https://www.instagram.com/p/DhUnxnbOjwJ/). Mosaigotchi is meant as a spiritual successor: it takes the idea of a needy partner living on a pixel gadget, the kinds of things such a pet does and the pace it does them at. Its name, characters, art and every line are its own.

## Run it

Play it at <https://mosaigotchi.pages.dev>, or run it yourself with Node 24 or newer:

```bash
npm install     # dependencies and the git hooks
npm run dev     # the simulator on http://localhost:4321
npm test        # the tests
npm run shot    # contact sheets of every scene and the starter pets, into shots/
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

Left alone, the pet starts things on its own, and waits longer between them the longer nobody touches it; a touch or a shake makes it lively again. It deals its lines like cards, so none comes twice in a row and each gets its turn, and it keeps count of what you were there for: the second rock is not the first, and a joke you did not laugh at comes up again. The lab (the Lab button, or a link ending in `#lab`) starts any scene on demand, sets the three needs and the battery, speeds time up (1x, 10x, 60x), takes your own inside jokes for the "has a take" gag, switches the real microphone and motion sensor on, and downloads `sprites.h`.

## Make your pet

The creator opens on first launch and again from the lab's "Look and voice". Every change shows on the device at once. (STYLE in the device's own menu is smaller: it puts the pet in the next colour of top.)

- **Ten starter pets** to take as they are or to start from: eight humans, a cat and a plant, between them six skin tones, locs, puffs, braids, a buzz cut, a hijab, a turban, a kippah, a beanie, glasses, a hearing aid, a cochlear implant, a wheelchair, a prosthetic leg and four builds.
- **Mix your own:** species, six skin tones, 12 hair styles in 12 colours, facial hair, four eye shapes, seven iris colours, skin marks, seven kinds of headwear, glasses, hearing devices, earrings, four builds, eight outfits, four kinds of leg wear, and a wheelchair or a prosthesis. Every part goes with every other, on every species: the skin tone is a cat's muzzle and paws or the clay of a plant's pot, and both wear the whole wardrobe. An option that changes nothing on the look as it stands is marked, and so is a field when none of its options does (a hat colour without a hat): a colour dims, a choice gets a dashed edge, and each closed section says how many of its fields are not seen.
- **Voice:** ten ready-made ones, from deadpan to bubbly, one for each starter pet. Tweak any of them with a tone, pitch, size, delivery (flat to lively) and pace, and hear every change. The voice is made on your own machine by a small speech engine the page brings along (some 2.7 MB, fetched after your first touch, or with the browser's data saver on only when you press "Hear it"); until it is there, and where it cannot run, the pet babbles.
- **Shuffle** rolls a random look and voice.

No option is tied to a gender, and no label says who a part is for.

## Docs

- [CHANGELOG.md](CHANGELOG.md): what changed for the pet and its owner, also at <https://mosaigotchi.pages.dev/changelog/>.
- [GLOSSARY.md](GLOSSARY.md): the words for the pet, what it does and what shows on its screen.
- [docs/setup.md](docs/setup.md): optional tools, the built site locally, the git hooks.
- [docs/architecture.md](docs/architecture.md): what each folder does and how a frame comes about.
- [docs/art-direction.md](docs/art-direction.md): why the pet and the page look the way they do, which directions were tried, and what is still open.
- [docs/activities.md](docs/activities.md): the engine design for adding activities.
- [docs/voice-research.md](docs/voice-research.md): how the pet's voice was chosen, and [tools/voice/README.md](tools/voice/README.md) how it is built.
- [docs/reel-gaps.md](docs/reel-gaps.md): what the reel has that we do not yet, and the plan for it.
- [docs/deployment.md](docs/deployment.md): how the site goes live.
- [tools/reel/README.md](tools/reel/README.md): the tools that cut the device out of the reel and read its timings.
- [AGENTS.md](AGENTS.md): the rules for changing the code.

## Licence

Two licences of ours, by kind of content, and one for the voice:

- **Code:** [MIT](LICENSE).
- **Art, writing and tunes:** [CC BY-NC-SA 4.0](LICENSE-ART.md). That is the pixel art of the characters and props, every line the pet shows or says, and the melodies. Reuse it non-commercially, share what you make under the same licence, and credit it to "Mosaigotchi" with a link to this repository.
- **The speech engine** in `public/voice/`: [Apache-2.0](public/voice/1/LICENSE.txt), by others. It is [starchy](https://github.com/thingino/starchy) with the [micro-voca](https://huggingface.co/oddadmix/micro-voca-english) model, changed as [the notice](public/voice/1/NOTICE.txt) says.

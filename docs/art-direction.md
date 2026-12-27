# Art direction

Why Mosaigotchi looks the way it does: the grid, the palette, the three directions that were tried, the one that won and what it took from the other two, how we stand to the reel, and what is still open. Decided on 2026-12-24. The rules that follow from it are in [src/engine/AGENTS.md](../src/engine/AGENTS.md) and [src/engine/parts/AGENTS.md](../src/engine/parts/AGENTS.md); this file is the record behind them. The page around the device has its own section, [The page](#the-page).

## What started it

The first version drew the pet on a 48 x 48 grid in 16 colours. Two things were wrong with it:

- The art looked much worse than the reel that inspired the genre (see the README's credit), although the device can show far more: its screen is a 480 x 480 AMOLED.
- The example pets were stereotypical.

So the screen grew, the palette grew, the art was redone from nothing, and showing many kinds of people became a goal in its own right.

## Grid and palette

| | Before | Now | Why |
|---|---|---|---|
| Logical screen | 48 x 48 | 80 x 80 | 480 / 80 gives a 6 px cell: a 5 px lit dot and a 1 px gap, so it still reads as a dot matrix and no dot is ever resampled. A head of 38 x 32 has room for an iris, a brow, glasses and a hearing device at once. |
| Palette | 16 colours | 32 fixed colours | Every material is drawn in three neighbours of one chain (rim light, flat fill, shade band). An eight step skin chain gives six tones of three steps each; the rest carry twelve hair colours and ten outfit colours. A fixed palette keeps a frame at one byte a pixel and the art portable to a C header. |
| Caption font | 3 x 5 | 5 x 7 | Twelve columns of 5 x 7 fit the wider screen and match the weight of the art. 3 x 5 stays for small print. |
| Display font | none | 8 x 12 | For the words on a card and the menu: eight columns, one flat colour per word. |

A look never names a palette colour directly. A part is drawn in slots (skin, hair, top, legs, accent, gear, tone), each with a rim, a fill and a shade letter, and `paintOf` in `src/engine/palette.ts` resolves them for one look, together with that skin tone's own line and blush colour and the iris colour.

## Three directions

Three directions were each drawn to the same brief on the new grid: a row of example pets, an idle screen, a choice, a text card, a close-up and a visit. Three judges looked at the sheets, each through one lens: craft, inclusion, and how it reads on the device.

| Direction | Idea | Strongest | Weakest |
|---|---|---|---|
| A, shaded chibi | A small figure with three tone shading, glossy eyes with a coloured iris, brows as their own part. | The best faces: the iris makes each pet an individual, and the close-up of a crying face was the most expressive frame. The soundest parts system. | Small in the frame (about 36 x 45 of 80 x 80), one stiff pose, and the dimmest at device size: dark hair and deep skin sank into the black screen. The weakest wheelchair and prosthesis. |
| B, bold sticker shapes | A big rounded head on a small body, flat fills, a die-cut edge around the whole figure, arm poses and floating emotes. | Reads fastest on a 2 inch screen. The edge makes dark hair and deep skin as bold on black as anything else. The best wheelchair, visible body builds, the plant. | The most generic face (one pair of dot eyes on everyone, no iris), flat skin, headwear simplified to the edge of generic, a white edge that was the brightest thing on screen. |
| C, portrait first | A bust that fills the screen, with a tiny figure for anything that needs a body. | The most careful headwear and hair (hijab with under-cap, turban with crossed folds, locs, eleven styles), the clearest hearing devices, the best mix of traits in one pet. | A bust is an avatar, not a pet: no floor, no walking, no wheelchair, no prosthesis. The tiny figure looked like another game. The default eyes read startled. |

## Why B won

Two of three judges put B first (inclusion and device); the craft judge preferred A.

- **It solves the hardest problem structurally.** The screen is black. Black hair, a dark beard and the deepest skin tone have to read on it as well as blond hair on light skin. A sticker edge does that for every look at once, instead of look by look.
- **It is a pet with a body.** The gags need a floor, a walk, a hand that holds something, a wheelchair that is a real chair. B had the biggest body and the only poses.
- **It is one set.** Every look and every scene on B's sheet belonged together. C broke into three scales with three styles.
- **It can be ours.** A is a well made generic chibi; B's sticker cut is a signature, as long as its edge is not a glowing white line (see below).

What B lacked was exactly what A and C were good at, so the decision was B with grafts.

## Grafts

From A:

- The coloured iris inside the eye, as its own field of a look.
- Brows as their own part, drawn last, over hair and hats.
- Skin in three steps, with a lit side and a shadow under hair and chin.
- A line and a blush colour per skin tone, so a blink, a smile and a cheek read on every tone.
- The cat.
- The composition of the close-up.

From C:

- The soft shadow pixel: a code that darkens whatever is under it through a lookup (`DARKER`), so one fringe shadow works on every tone.
- The hijab with its under-cap band and fold lines, and the turban with crossed folds and a peak.
- The behind-the-ear hearing aid, and the cochlear implant with coil, cable and processor.
- The wider range of hair.
- Meter bars in segments.
- The chest-up bust for screens with buttons, so the buttons no longer cover hands and legs.

## The reel and us

Mosaigotchi is a spiritual successor of the reel that started the genre. The reel is the reference for what such a pet does, how it shows it and how fast: [reel-gaps.md](reel-gaps.md) has what we take and what is still to come.

- **Our own name and our own cast.** No starter pet is the reel's character.
- **We write our lines.** A gag may share its premise with the reel, and a nod to it is welcome. A script is not lifted from it.
- **We draw our art.** Study the reel's frames as closely as you like (`tools/reel/` straightens them for that); the sprites are drawn on our grid.
- **The reel's footage stays out of the repo.** `tools/reel/` says where it goes instead.
- **Filled sticker shapes are our look.** That is a choice of art direction (see "Why B won"), not a ban on anything else. A line effect, a gradient in a card's lettering, a spiky hair style, something that circles the pet: all open where a scene is better for it. Try it on a sheet first.
- **The sticker edge is a pale tint of the look, never white.** White would be the brightest thing on the screen. The tint is `PALE` in `palette.ts` (of the top's colour on a human, of the coat on a cat or a plant), and it is dropped in the close-up. A white or grey look gets a dimmer edge (grey or dusk), not a paler one.

## The cast

Ten starter pets (`EXAMPLES` in `src/engine/looks.ts`). The rule for them: together they show the range, and no single one is a type. Traits are mixed against expectation (grey locs with a pink sweater, a pink turban with a mint tunic, a full beard with a bun and a skirt), skin tones are spread over hair, headwear and aids instead of paired with them, the wheelchair user and the pet with a prosthesis are not the same pet as the one with a hearing device, and two of the ten are not human.

Names are pet names of at most eight characters, never a person's name that points at an ethnicity. A blurb is about taste and habits in the page's dry voice. It never describes how the pet looks, and it never labels a group.

Nothing is gender coded: no option, label or colour says who it is for, and every part goes with every other.

## What the judges asked for, and where it stands

Every request has one status here. The list was checked on 2026-12-25 against renders of each part and scene, not against the ASCII.

Done:

- A coloured iris as its own field of a look, in seven colours, and four eye shapes to pick from.
- Lit skin on all six tones, with per-tone line and blush; every face checked on the lightest and the deepest tone.
- Hijab, turban, hearing aid and cochlear implant redrawn from C's versions; the hijab's drape ends on the shoulders, so hands show.
- The wheelchair has a backrest and push handles, and hands rest on the rims.
- Walking, holding, cheering and dancing poses.
- Lying down: the head rests upright on the floor and the body stretches out behind it, on a floor that stays clear of the sub band. It is the standing body turned a quarter, not a drawing of its own. A wheelchair user stays in the chair.
- The full beard keeps the ears: they show beside the sideburns.
- The moustache is a bar with drooping ends above the mouth, so in red or ginger it no longer reads as lips.
- A two pet layout for the visit at reduced size, with both pets fully on screen.
- Meters with a margin, in segments; a heavier name line in captions; flat lettering on cards; a flat pot for the plant.
- The bust on choice screens; a redrawn close-up without the edge.
- The edge as a pale tint per look instead of white.
- Locs have separation lines. The drafting tools are retired: the ASCII modules are the only source.
- The prosthesis: a short socket in the gear colour at the knee, a joint, and a metal pylon that is the longest part, below shorts and below a skirt. In trousers the trouser leg ends above the ankle and the pylon shows under its cuff (`LEG_PROSTHESIS_TROUSERS` in `src/engine/parts/legs.ts`), so the screen shows the leg wear the creator names.
- Hearing devices and headwear are worn the way they are: a hijab goes over the device and shows it only as a bulge in the cloth, a turban, beanie, cap or head wrap is pulled over the top of it, and a kippah or a headband leaves it in full view (`headStack` in `src/engine/parts/heads.ts`). A hijab also covers ears and earrings.
- Glasses have frames two pixels thick, a lit ring and a shade ring, so one of the two shows on every skin tone.
- Long hair has a parting, a shine band, side locks that taper to a point, and ends of different lengths below the shoulders.
- The turban takes all hair in. A kippah nests into high hair instead of perching on it.
- Vitiligo is three uneven patches, three steps up the skin chain from the tone they are on, clear of the mouth and the cheeks. Stubble is dots in the tone's line colour, so it shows on every tone and on fur and leaves.
- Hair on a cat is its coat one step darker (`tuftOf` in `palette.ts`).
- A plant's leaves are never a skin tone: brown turns to burgundy and dark brown to wine (`leafOf`). A brown hair colour that would melt into the skin moves two steps darker; on the deepest tones, where the chain ends, dark brown becomes a night fill and brown a caramel lighter than the skin (`hairOn`).
- The caption no longer runs over hair and hats: see "Captions and the standing pet" below.

Half done, with what is missing:

- **Brows.** Five shapes are drawn, but they belong to the expressions (`FACES` in `src/engine/parts/heads.ts`), not to a look: every pet has the same brows in the same mood. The judges asked for two or three brow variants per look.
- **The zoom.** Drawn by hand at close-up size (`BIG_OF` in `src/engine/draw/closeup.ts`): the four eye shapes, the happy, love and shock eyes, the wet lower lid, the five brows and six mouths. That covers the neutral, happy, love, shock and sad faces. Still the small parts doubled: the eyes of the cry, blink and dizzy faces, the half and the low lid, tears, the other mouths, and everything around the face (hair, headwear, glasses, hearing devices). Doubled stubble reads as large dots. A look with a hearing device is framed a little to the side, so the device stays in the picture.
- **Locs.** The separation lines are in, but grey locs still read as one mass at device size. The beads sit at shoulder height instead of on the tips, and they are not the larger beads the device judge asked for.

Still open:

- **The edge on the real screen.** Nothing has been seen on the AMOLED. The pale tints (cream, foam, sky, lilac, rose, silver) are bright and may bloom. The fallback is grey for every look: `EDGE` in `palette.ts`, which is what a prop already gets.
- **Big hair.** Afro, curls, crop and bun are B's first drawings with only a forehead shadow added. The afro's texture is sparse dashes. A beanie, a cap or a head wrap over big hair cuts it off in a straight line.
- **Builds.** Broad and slim are close at device size; arms do not get thicker with the build.
- **The cat.** A grey cat merges with the grey frame of the wheelchair.
- **Small marks.** The scar and the mole are faint on the deepest tones. On the lightest tone the skin chain ends one step above the skin, so vitiligo patches are faint there.
- **Facial hair on a plant** is a pale outline, and a pink or red moustache sits close to the colour of the lips.
- **The visit's small figures** are schematic: 2 x 3 eyes, and big hair becomes a plain hood.
- **No prosthetic arm.**

Asked for and not taken up:

- **A seventh skin tone.** The palette is full at 32 colours. Its skin chain has eight steps, which gives six tones of three neighbours each; a seventh tone needs a ninth step, and that slot would have to come from the hair or the outfit colours.
- **A sit pose.** The poses are stand, cheer, walk, hold, lie and dance (`PoseId` in `types.ts`). Sitting exists only as the wheelchair's seat. No scene asks for it yet, so it was not drawn.
- **A nose.** Only the cat has one. C's nose overlay was not carried over, and no decision against it is recorded: it was not tried on B's face.

## Open decisions for the maintainer

- **Tall pets lose their feet.** This is the cost of the caption rule below. Of the ten starters, Zest, Doodle, Fig, Crumb, Socks and Moss stand six or seven rows below the screen on every standing scene, the creator's preview included: no shoes, and of Zest no legs at all. Kiwi, the only starter with a prosthesis, used to be one of them; Kiwi and Doodle swapped hair styles (braids and puffs) so that Kiwi stands whole and the prosthesis shows. A custom pet with tall hair and a prosthesis still loses the pylon. The ways out each cost something: a smaller figure for tall looks, or a caption of one line while a tall pet stands.
- **The sub band hides the legs** while it shows, and with them a prosthesis or the wheels of a chair.
- **The battery as a fourth meter** on the idle screen. The scenes put it there, on the right under the ego meter, beside the three needs the owner looks after. It is an addition nobody asked for: keep it or drop it.
- **Old saves.** A save of the 48 x 48 version keeps its pet and gets the nearest look in the new parts, not the same one. Its sixteen colours map to today's by a spelled-out table (`V1_CLOTH`, `V1_HAIRS`, `V1_SKIN` in `src/engine/persist.ts`), so a hue stays the hue its owner picked.

## Every part on every species

Decided on 2026-12-27. Until then a cat ignored the skin tone, the outfit and the leg wear, and a plant those and the build, the wheelchair and the prosthesis: the creator offered picks that did nothing. The choice was to remove such fields or to give them a meaning. The maintainer preferred new combinations, so a field is marked as not seen only when a hat covers it or there is nothing to colour.

- **The skin tone** is a slot of its own (`tone`): the muzzle, belly, paws and tail tip of a cat, the clay of a plant's pot. The creator calls the field by what it colours (`labelOn`).
- **The cat is dressed** like anybody, with paws for shoes. Its old look, fur and a neckerchief, is an outfit now, which people and pots wear as well.
- **The plant has legs.** Its pot takes the place of the torso, one shape per build, with cloth between a bare lip and a bare foot, leaves for arms and roots for feet. Leg wear, a wheelchair and a prosthesis then fit without a drawing of their own. The cost: it is nine rows taller, so Moss joins the tall pets that lose their feet.
- **Knee socks** are new leg wear, so a cat or a plant can go without trousers and still show the legs colour.
- **Small parts that were hidden now show:** earrings lie over long hair, a mole and a scar over a beard, a sprout pokes out through a beanie, a tunic ends above a skirt, and vitiligo has a patch between the eyes that nothing covers.
- **Old saves** (schema 2) keep the picture their owner knew: `lookV2` in `src/engine/persist.ts` sets the fields that never showed.

What is left are colours that share a shade where only that shade shows: puffs under a head wrap look the same in red and pink, or in black and dark brown, and so does the button of a cap in yellow and green. The creator marks such an option (`idleOptions` in `src/ui/lookForm.ts`).

## Captions and the standing pet

Decided on 2026-12-25, after captions ran over afros, puffs, buns, the turban, the beanie and the plant's sprout. The layout in `src/engine/draw/stage.ts` and `hud.ts`:

- A caption stands on a band that is cleared to black: two lines take rows 0 to 16 (`CAPTION_ROWS`), and nothing of the pet or of a particle is drawn in it. There is no halo any more.
- A standing pet is placed from the top of its picture, hair and hat included, right under that band (`standOf`). A pet of up to 63 rows stands whole, on ground row 77 to 79.
- A taller pet moves down, at most to ground row 86 (`GROUND_MAX`), so its shoes leave the bottom of the screen; what is still too tall is cut off straight by the band (five rows of the pom on Socks' beanie, three of Zest's turban, two of Fig's and Doodle's hair). `caption.test.ts` holds this.
- A question above the choice buttons is one line, so the bust under it keeps the tip of a tall hat. The sub line stands on its own band of ten rows at the bottom, which covers the feet while it shows.
- A pet keeps its place from scene to scene: the ground row is measured once per look, not per caption.

What it costs is under "Open decisions for the maintainer".

## The page

The page is an electronics workbench. The ground is the blue of an ESD mat with its printed grid, a panel is a deeper cut of the same blue, and the one accent is the yellow of an ESD label. The maintainer confirmed on 2026-12-27 that this is a direction to hold to.

- **A new panel inherits both:** the mat's blues and yellow as the only accent. Two things have colours of their own: errors and an armed reset button (`--alert`), and the lab's swatches, which follow the meters.
- **The device stays the loud thing.** What stands beside it is bench furniture: native controls in the mat's palette.

The tokens are at the top of [`src/styles/global.css`](../src/styles/global.css); the bench itself is in [`src/styles/bench.css`](../src/styles/bench.css).

## How to look at it

Pixel art cannot be judged as ASCII. `npm run shot` draws every state and the starter pets into `shots/` with the engine alone, at device size (480 px a screen). Look at a sheet both whole and at one screen's true size before deciding anything about a part.

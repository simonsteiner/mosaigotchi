# The pet's parts

Rules for the art in `src/engine/parts/` and for what a look is made of. The reasons are in `docs/art-direction.md`.

- **A look is a row of option ids** (`Look` in `src/engine/types.ts`), and `LOOK_FIELDS` in `src/engine/looks.ts` is the table of every field and its options. The creator form, `cleanLook`, `randomLook` and the save format all follow from that table.
- **To add a part** (a hair style, a hat, an outfit): draw it in an ASCII module here and give it an entry (id and label) in the table of `heads.ts` (head side) or `bodies.ts` (body side). Nothing else. A part's constant name is unique across all modules.
- **To add an art module:** also list it in `PART_MODULES` in `src/hal/artIndex.ts`. `src/hal/cExporter.test.ts` fails with the file's name until it is there.
- **To add a colour option:** add a ramp to `SKIN`, `HAIR_COLORS`, `COLORS` or `IRIS` in `src/engine/palette.ts`, built from the 32 colours.
- **To add a whole field:** add it to `HeadLook` and `HEAD_FIELDS` in `heads.ts`, or to `BodyLook` and `BODY_FIELDS` in `bodies.ts`, and to `PLAIN_LOOK` in `src/engine/looks.ts`. An older save gets the field's "none", or else the plain look's value (`fallbackOf`).
- **A part never names a look's colour.** It uses a slot (skin, hair, top, legs, accent, gear, tone), each with three letters for rim light, flat fill and shade band, plus the look's line, blush, iris and patch codes and the Shade code that darkens what is under it.
- **Every part combines with every other, on every species and build.** `src/engine/draw/pet.test.ts` draws random looks in every pose and `bodies.test.ts` every body. Check a new head part against the hats and the hearing devices by looking at a sheet.
- **Every field does something on every species.** A cat and a plant wear every outfit and leg wear and get around in every way. The tone slot is the picked skin tone on all of them: a cat's muzzle, belly and paws, the clay of a plant's pot (a build is a pot's shape). A field that colours something else on a species says so in `labelOn`. `src/ui/lookForm.test.ts` fails when an option makes no picture of its own on a species.
- **Nothing is gender coded.** No option, label or colour says who a part is for (`src/engine/looks.test.ts` checks the labels). Starter pets have pet names, and their blurbs are about habits, never about how a group looks.
- **Derived parts are not drawn twice.** `bodyOps.ts` and `headOps.ts` mirror, move, recolour, crop, cut and shade drawn parts. `sprites.h` exports only the drawn ones, so the firmware has to port those transforms.
- **The sticker edge is a pale tint of the look** (`PALE` in `src/engine/palette.ts`, picked in `paintOf`), never white, and is dropped in the close-up.

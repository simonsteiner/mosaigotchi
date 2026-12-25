// The head every other part is fitted to, and the eyes of the faces that
// close or change them (FACE_*). Offsets are from the top left corner of
// the head, a 38 x 32 box; the ears reach outside it. Skin is drawn in
// three steps: "S" the lit side, "s" the base, "z" the shadow of the chin
// and the far side. Eyes sit on columns 5 to 12 and 25 to 32, rows 13 to
// 20; the skin under them is plain "s" so a lid can cover them.

import { part } from "../sprite.ts";

/** Face: blink. Closed lashes with a lit lower lid. 28 x 4. */
export const FACE_BLINK = part(
  5,
  16,
  `
    e......e............e......e
    ee....ee............ee....ee
    .eeeeee..............eeeeee.
    ..SSSS................SSSS..
  `,
);

/** Face: happy. Eyes shut in two arcs. 28 x 5. */
export const FACE_HAPPY = part(
  5,
  14,
  `
    ..eeee................eeee..
    .eeeeee..............eeeeee.
    eee..eee............eee..eee
    ee....ee............ee....ee
    e......e............e......e
  `,
);

/** Face: cry. Eyes squeezed shut. 28 x 7. */
export const FACE_CRY = part(
  5,
  14,
  `
    ee........................ee
    .eee....................eee.
    ...eeee..............eeee...
    .....eee............eee.....
    ...eeee..............eeee...
    .eee....................eee.
    ee........................ee
  `,
);

/** Face: dizzy. Two spirals. 28 x 8. */
export const FACE_DIZZY = part(
  5,
  13,
  `
    ..eeee................eeee..
    .ewwwwe..............ewwwwe.
    ewweewwe............ewweewwe
    ewewwewe............ewewwewe
    ewewwwwe............ewewwwwe
    ewweeee.............ewweeee.
    .ewwww...............ewwww..
    ..eeee................eeee..
  `,
);

/** Face: love. Heart eyes. 28 x 7. */
export const FACE_LOVE = part(
  5,
  14,
  `
    .rr..rr..............rr..rr.
    rwPrrrrr............rwPrrrrr
    rPrrrrrr............rPrrrrrr
    rrrrrrrr............rrrrrrrr
    .rrrrrr..............rrrrrr.
    ..rrrr................rrrr..
    ...rr..................rr...
  `,
);

/** Face: shock. Wide eyes, small pupils. 28 x 8. */
export const FACE_SHOCK = part(
  5,
  13,
  `
    ..eeee................eeee..
    .ewwwwe..............ewwwwe.
    ewwwwwwe............ewwwwwwe
    ewwwwwwe............ewwwwwwe
    ewweewwe............ewweewwe
    ewweewwe............ewweewwe
    .ewwwwe..............ewwwwe.
    ..eeee................eeee..
  `,
);

/** Head without ears, for the pets that are not human. 38 x 32. */
export const HEAD_PLAIN = part(
  0,
  0,
  `
    ............SSSSSSSSSsssss............
    ........SSSSSSSSSSSSSsssssssss........
    ......SSSSSSSssssssssssssssssssz......
    .....SSSSsssssssssssssssssssssssz.....
    ....SSSssssssssssssssssssssssssssz....
    ...SSSssssssssssssssssssssssssssszz...
    ..SSSssssssssssssssssssssssssssssszz..
    ..SSSssssssssssssssssssssssssssssszz..
    .SSSssssssssssssssssssssssssssssssszz.
    .SSSssssssssssssssssssssssssssssssszz.
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSsssssssssssssssssssssssssssssssszzz
    SSSssssssssssssssssssssssssssssssszzzz
    SSSssssssssssssssssssssssssssssssszzzz
    .SSSssssssssssssssssssssssssssssszzzz.
    .SSSssssssssssssssssssssssssssssszzzz.
    ..sssssssssssssssssssssssssssssszzzz..
    ..ssssssssssssssssssssssssssssszzzzz..
    ...szssssssssssssssssssssssssszzzzz...
    ....zzszssssssssssssssssssssszzzzz....
    .....zzzzzzzsssssssssssssszzzzzzz.....
    ......zzzzzzzzzzzzzzzzzzzzzzzzzz......
    ........zzzzzzzzzzzzzzzzzzzzzz........
    ............zzzzzzzzzzzzzz............
  `,
);

/** Human head with ears. 44 x 32. */
export const HEAD = part(
  -3,
  0,
  `
    ...............SSSSSSSSSsssss...............
    ...........SSSSSSSSSSSSSsssssssss...........
    .........SSSSSSSssssssssssssssssssz.........
    ........SSSSsssssssssssssssssssssssz........
    .......SSSssssssssssssssssssssssssssz.......
    ......SSSssssssssssssssssssssssssssszz......
    .....SSSssssssssssssssssssssssssssssszz.....
    .....SSSssssssssssssssssssssssssssssszz.....
    ....SSSssssssssssssssssssssssssssssssszz....
    ....SSSssssssssssssssssssssssssssssssszz....
    ...SSSsssssssssssssssssssssssssssssssszzz...
    ...SSSsssssssssssssssssssssssssssssssszzz...
    ...SSSsssssssssssssssssssssssssssssssszzz...
    ...SSSsssssssssssssssssssssssssssssssszzz...
    .ssSSSsssssssssssssssssssssssssssssssszzzss.
    .ssSSSsssssssssssssssssssssssssssssssszzzss.
    SszSSSsssssssssssssssssssssssssssssssszzzzsz
    SszSSSsssssssssssssssssssssssssssssssszzzzsz
    SszSSSsssssssssssssssssssssssssssssssszzzzsz
    SszSSSsssssssssssssssssssssssssssssssszzzzsz
    .ssSSSssssssssssssssssssssssssssssssszzzzss.
    .ssSSSssssssssssssssssssssssssssssssszzzzzz.
    ....SSSssssssssssssssssssssssssssssszzzz....
    ....SSSssssssssssssssssssssssssssssszzzz....
    .....sssssssssssssssssssssssssssssszzzz.....
    .....ssssssssssssssssssssssssssssszzzzz.....
    ......szssssssssssssssssssssssssszzzzz......
    .......zzszssssssssssssssssssssszzzzz.......
    ........zzzzzzzsssssssssssssszzzzzzz........
    .........zzzzzzzzzzzzzzzzzzzzzzzzzz.........
    ...........zzzzzzzzzzzzzzzzzzzzzz...........
    ...............zzzzzzzzzzzzzz...............
  `,
);

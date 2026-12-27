// The plant's body: one pot per build, its clay in the picked skin tone,
// roots for feet, and two leaves that do what arms do. bodies.ts dresses
// the pot between its lip and its foot. A leaf is the one on the screen's
// right (bodyLeaves.ts mirrors it). Offsets are from the top left corner
// of the head.

import { part } from "../sprite.ts";

/** Pot: small build: a slim cup. 22 x 15. */
export const POT_SMALL = part(
  8,
  30,
  `
    .XXXXXXXXXXXXXXXXXXZZ.
    XYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYZZ
    .ZZZZZZZZZZZZZZZZZZZZ.
    ..XXYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYZZZ..
    ...XXYYYYYYYYYYYZZZ...
    ...XYYYYYYYYYYZZZZZ...
    ...XYYYYYYYYYYZZZZZ...
    ....ZZZZZZZZZZZZZZ....
  `,
);

/** Pot: slim build: the classic flower pot. 28 x 15. */
export const POT_SLIM = part(
  5,
  30,
  `
    .XXXXXXXXXXXXXXXXXXXXXXXXZZ.
    XYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    .ZZZZZZZZZZZZZZZZZZZZZZZZZZ.
    ..XXYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYZZZ..
    ...XXYYYYYYYYYYYYYYYYYZZZ...
    ...XXYYYYYYYYYYYYYYYYYZZZ...
    ...XXYYYYYYYYYYYYYYYYYZZZ...
    ....XYYYYYYYYYYYYYYZZZZZ....
    ....XYYYYYYYYYYYYYYZZZZZ....
    .....ZZZZZZZZZZZZZZZZZZ.....
  `,
);

/** Pot: round build: a bowl. 32 x 15. */
export const POT_ROUND = part(
  3,
  30,
  `
    ....XXXXXXXXXXXXXXXXXXXXXXZZ....
    ...XYYYYYYYYYYYYYYYYYYYYYYYZZ...
    ...XYYYYYYYYYYYYYYYYYYYYYYYZZ...
    ...XYYYYYYYYYYYYYYYYYYYYYYYZZ...
    ...XYYYYYYYYYYYYYYYYYYYYYYYZZ...
    ....ZZZZZZZZZZZZZZZZZZZZZZZZ....
    .XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ.
    XXYYYYYYYYYYYYYYYYYYYYYYYYYYYZZZ
    XXYYYYYYYYYYYYYYYYYYYYYYYYYYYZZZ
    XXYYYYYYYYYYYYYYYYYYYYYYYYYYYZZZ
    XXYYYYYYYYYYYYYYYYYYYYYYYYYYYZZZ
    .XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ.
    ..XYYYYYYYYYYYYYYYYYYYYYYZZZZZ..
    ..XYYYYYYYYYYYYYYYYYYYYYYZZZZZ..
    ....ZZZZZZZZZZZZZZZZZZZZZZZZ....
  `,
);

/** Pot: broad build: a wide planter. 34 x 15. */
export const POT_BROAD = part(
  2,
  30,
  `
    .XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXZZ.
    XYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    XYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYZZ
    .ZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ.
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ..XXYYYYYYYYYYYYYYYYYYYYYYYYYZZZ..
    ...XYYYYYYYYYYYYYYYYYYYYYYZZZZZ...
    ...XYYYYYYYYYYYYYYYYYYYYYYZZZZZ...
    ....ZZZZZZZZZZZZZZZZZZZZZZZZZZ....
  `,
);

/** Feet of a plant: a knot of roots, toes to the right. 8 x 3. */
export const ROOTS = part(
  21,
  56,
  `
    .hhhhhj.
    hhhjhhhj
    hj.hj.hj
  `,
);

/** Leaf at rest, drooping out. 19 x 11. */
export const LEAF_DOWN = part(
  26,
  28,
  `
    .....hhhhhhhhh.....
    ..hhhhhhhhhhhhh....
    .hhhhhhhhhhhhhh....
    hhhhhhHHHHHhhhhh...
    jhhhhhHHHHHHhhhhh..
    .jjhhhhhhhhhHHhhh..
    ..jjjjjjhhjhhHHhhh.
    .....jjjjjjjhhHHhh.
    ..........jjjjhHhh.
    ............jjjjhhh
    .................j.
  `,
);

/** Leaf raised. 21 x 15. */
export const LEAF_UP = part(
  26,
  21,
  `
    ...................h.
    .................hhhh
    ...............hhhhh.
    .............hhhhHHh.
    ............hhhhHHhh.
    ...........hhhhHHhhh.
    ........hhhhhhhHhhh..
    .....hhhhhhhhhHhhhh..
    ..hhhhhhhhhhhHhhhh...
    .hhhhhhhhhhhHHhhhh...
    hhhhhhhHHHHHHhhhh....
    jhhhhhhhhhhhhhhhh....
    .jjhhhhhhhhhhhhh.....
    ..jjjjjjjjjjjhh......
    ......jjjjjjjj.......
  `,
);

/** Leaf held out: it offers what the pet holds. 21 x 9. */
export const LEAF_OUT = part(
  26,
  27,
  `
    ........hhhh.........
    .....hhhhhhhhhhh.....
    ..hhhhhhhhhhhhhhhh...
    .hhhhhhhhhhhhhhhhhhh.
    hhhhhhHHHHHHHHHHHHhhh
    jhhhhhhhhhhhhhhhhhhj.
    .jjhhhhhhhhhhhhhjj...
    ..jjjjjjjjjjjjjjj....
    .....jjjjjjjjj.......
  `,
);

/** Leaf half up: a step, a wave. 21 x 10. */
export const LEAF_WAVE = part(
  26,
  25,
  `
    ................hh.h.
    ..........hhhhhhhhhhh
    ......hhhhhhhhhhhHhh.
    ....hhhhhhhhhhhHHhhh.
    ..hhhhhhhhhhhHHhhhh..
    .hhhhhhhhHHHHHhhhh...
    hhhhhhhHHHhhhhhhh....
    jhhhhhhhhhhhhhhhh....
    .jjhhhhhhhhhjhh......
    ..jjjjjjjjjjjj.......
  `,
);

/** Leaf hanging limp. 15 x 15. */
export const LEAF_FLOP = part(
  26,
  28,
  `
    .......hh......
    ..hhhhhhhhhhh..
    .hhhhhhhhhhhhh.
    hhhhhhhhhhhhhh.
    jhhhhhHHHHhhhh.
    .jjhhhhhhhHhhhh
    ..jjjjhhhhHhhhh
    ....jjjjhhHhhhh
    ......jjhhHHhhh
    .......jjhhHhhh
    ........jhhHhh.
    .........jhHhh.
    ..........jhhh.
    ...........jhh.
    ............j..
  `,
);

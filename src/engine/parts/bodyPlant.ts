// The plant's body: a terracotta pot with a lip in the top colour, and
// two leaves that do what arms do. A leaf is the one on the screen's right
// (bodies.ts mirrors it). Offsets are from the top left corner of the
// head.

import { part } from "../sprite.ts";

/**
 * The pot: terracotta with one shade band, its whole lip glazed in the
 * top colour, so a change of outfit shows on a plant. 30 x 18.
 */
export const POT = part(
  4,
  31,
  `
    .TTTTTTTTTTTTTTTTTTTTTTTTTTyy.
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    .yyyyyyyyyyyyyyyyyyyyyyyyyyyy.
    ..FFFFFFFFFFFFFFFFFFFFFFFFII..
    ..FFFFFFFFFFFFFFFFFFFFFFFFII..
    ..FFFFFFFFFFFFFFFFFFFFFFFFII..
    ...FFFFFFFFFFFFFFFFFFFFFFII...
    ...FFFFFFFFFFFFFFFFFFFFFFII...
    ...FFFFFFFFFFFFFFFFFFFFFFII...
    ....FFFFFFFFFFFFFFFFFFFFII....
    ....FFFFFFFFFFFFFFFFFFFFII....
    ....FFFFFFFFFFFFFFFFFFFFII....
    .....FFFFFFFFFFFFFFFFFFII.....
    .....FFFFFFFFFFFFFFFFIIII.....
    ......IIIIIIIIIIIIIIIIII......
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

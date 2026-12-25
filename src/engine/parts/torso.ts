// Torsos, one per build, drawn in the top colour: a flat fill with a shade
// band down the right and along the hem. An outfit (outfits.ts) is laid
// over a torso and cut to its shape, so every outfit fits every build.
// Offsets are from the top left corner of the head.

import { part } from "../sprite.ts";

/** Torso: small build. 20 x 17. */
export const TORSO_SMALL = part(
  9,
  27,
  `
    ...ttttttttttttyy...
    .ttttttttttttttttyy.
    .ttttttttttttttttyy.
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    ttttttttttttttttttyy
    .yttttttttttttttyyy.
    .yyyyyyyyyyyyyyyyyy.
    ...yyyyyyyyyyyyyy...
  `,
);

/** Torso: slim build. 24 x 19. */
export const TORSO_SLIM = part(
  7,
  27,
  `
    ....ttttttttttttttyy....
    ..ttttttttttttttttttyy..
    .ttttttttttttttttttttyy.
    .ttttttttttttttttttttyy.
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    ttttttttttttttttttttttyy
    .ttttttttttttttttttttyy.
    .yyttttttttttttttttyyyy.
    ..yyyyyyyyyyyyyyyyyyyy..
    ....yyyyyyyyyyyyyyyy....
  `,
);

/** Torso: round build. 30 x 20. */
export const TORSO_ROUND = part(
  4,
  27,
  `
    ........ttttttttttttyy........
    .....ttttttttttttttttttyy.....
    ...ttttttttttttttttttttttyy...
    ..ttttttttttttttttttttttttyy..
    .ttttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttttyy.
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttttyy
    yttttttttttttttttttttttttttyyy
    .yttttttttttttttttttttttttyyy.
    ..yttttttttttttttttttttttyyy..
    ...yyyttttttttttttttttyyyyy...
    ....yyyyyyyyyyyyyyyyyyyyyy....
    .......yyyyyyyyyyyyyyyy.......
  `,
);

/** Torso: broad build. 28 x 19. */
export const TORSO_BROAD = part(
  5,
  27,
  `
    ...ttttttttttttttttttttyy...
    .ttttttttttttttttttttttttyy.
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    ttttttttttttttttttttttttttyy
    .ttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttyy.
    .ttttttttttttttttttttttttyy.
    ..ttttttttttttttttttttttyy..
    ..ttttttttttttttttttttttyy..
    ..yyttttttttttttttttttyyyy..
    ...yyyyyyyyyyyyyyyyyyyyyy...
    .....yyyyyyyyyyyyyyyyyy.....
  `,
);

// Legs, feet and what replaces them: one sprite per leg, drawn as the leg
// on the screen's right of the slim build. bodies.ts places a leg under
// each hip of the build; only the feet are mirrored, so both legs keep
// their shade on the right. A standing leg is 12 rows and a foot 3.
// Offsets are from the top left corner of the head.

import { part } from "../sprite.ts";

/** A leg in trousers. 7 x 12. */
export const LEG_TROUSERS = part(
  21,
  44,
  `
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    qqqqqqq
  `,
);

/** A leg in shorts: the knee and shin show. 7 x 12. */
export const LEG_SHORTS = part(
  21,
  44,
  `
    llllllq
    llllllq
    llllllq
    llllllq
    qqqqqqq
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
  `,
);

/** A bare leg with a sock, under a skirt or a tunic. 7 x 12. */
export const LEG_BARE = part(
  21,
  44,
  `
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .wwwwg.
    .wwwwg.
  `,
);

/**
 * A prosthetic leg below shorts: a short socket in the gear colour at
 * the knee, the joint with its bolt, then the metal pylon down to the
 * foot. The metal is the longest part, so it reads as a prosthesis in
 * every gear colour, white and mint included. 7 x 12.
 */
export const LEG_PROSTHESIS = part(
  21,
  44,
  `
    llllllq
    llllllq
    llllllq
    llllllq
    qqqqqqq
    .12223.
    .12223.
    .gGeGG.
    ..gG...
    ..gG...
    ..gG...
    ..gG...
  `,
);

/** The same leg under a skirt or a tunic. 7 x 12. */
export const LEG_PROSTHESIS_BARE = part(
  21,
  44,
  `
    .ssssz.
    .ssssz.
    .ssssz.
    .ssssz.
    .12223.
    .12223.
    .gGeGG.
    ..gG...
    ..gG...
    ..gG...
    ..gG...
    ..gG...
  `,
);

/**
 * The same leg in trousers: the trouser leg ends above the ankle, so the
 * pylon shows between its cuff and the foot. 7 x 12.
 */
export const LEG_PROSTHESIS_TROUSERS = part(
  21,
  44,
  `
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    llllllq
    qqqqqqq
    ..gG...
    ..gG...
    ..gG...
    ..gG...
  `,
);

/** A shoe, toe to the right. 8 x 3. */
export const SHOE = part(
  21,
  56,
  `
    .wwwwww.
    wwwwwwww
    GggggggG
  `,
);

/** The foot of a prosthetic leg: the pylon runs into a flat shoe. 8 x 3. */
export const SHOE_PYLON = part(
  21,
  56,
  `
    ..gG....
    wwwwwwww
    GggggggG
  `,
);

/** A cat's foot. 8 x 3. */
export const PAW = part(
  21,
  56,
  `
    .ssssss.
    SSSSSSSs
    SzSSzSSz
  `,
);

/** A seated leg in trousers: thigh towards us, shin down. 8 x 10. */
export const SEAT_TROUSERS = part(
  20,
  44,
  `
    lllllllq
    lllllllq
    lllllllq
    lllllllq
    qqqqqqqq
    .llllllq
    .lllllq.
    .lllllq.
    .lllllq.
    .qqqqqq.
  `,
);

/** A seated leg in shorts. 8 x 10. */
export const SEAT_SHORTS = part(
  20,
  44,
  `
    lllllllq
    lllllllq
    lllllllq
    lllllllq
    qqqqqqqq
    ..ssssz.
    ..ssssz.
    ..ssssz.
    ..ssssz.
    ..ssssz.
  `,
);

/** A seated bare leg with a sock. 8 x 10. */
export const SEAT_BARE = part(
  20,
  44,
  `
    .ssssssz
    .ssssssz
    .ssssssz
    .ssssssz
    .zzzzzzz
    ..ssssz.
    ..ssssz.
    ..ssssz.
    ..wwwwg.
    ..wwwwg.
  `,
);

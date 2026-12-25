// What a face is put together from: open eyes in the look's own shape,
// lids, brows, mouths, cheeks and tears. heads.ts picks one of each for a
// face. Offsets are from the top left corner of the head. Eyes are ink
// with the look's iris ("@") and white sparkles; brows and closed mouths
// are drawn in "#", the line colour of the skin tone; cheeks in "*".

import { part } from "../sprite.ts";

/** Eyes: round and glossy. 28 x 8. */
export const EYES_ROUND = part(
  5,
  13,
  `
    ..eeee................eeee..
    .eeeeee..............eeeeee.
    ewweeeee............ewweeeee
    ewweeeee............ewweeeee
    eeeeee@e............eeeeee@e
    eee@@@@e............eee@@@@e
    .e@@@we..............e@@@we.
    ..eeee................eeee..
  `,
);

/** Eyes: round under a straight, relaxed lid. 28 x 8. */
export const EYES_RELAXED = part(
  5,
  13,
  `
    ............................
    .%%%%%%..............%%%%%%.
    eeeeeeee............eeeeeeee
    ewweeeee............ewweeeee
    ewweee@e............ewweee@e
    eee@@@@e............eee@@@@e
    .e@@@we..............e@@@we.
    ..eeee................eeee..
  `,
);

/** Eyes: a low oval. 28 x 6. */
export const EYES_OVAL = part(
  5,
  15,
  `
    ..eeee................eeee..
    eeeeeeee............eeeeeeee
    ewweee@e............ewweee@e
    ewe@@@@e............ewe@@@@e
    .e@@@we..............e@@@we.
    ..eeee................eeee..
  `,
);

/** Eyes: small. 26 x 6. */
export const EYES_SMALL = part(
  6,
  15,
  `
    .eeee................eeee.
    ewweee..............ewweee
    ewweee..............ewweee
    eeee@e..............eeee@e
    ee@@we..............ee@@we
    .eeee................eeee.
  `,
);

/** Lid lowered a little: smug. Covers the top of any eye. 28 x 3. */
export const LID_HALF = part(
  5,
  13,
  `
    ssssssss............ssssssss
    ssssssss............ssssssss
    eeeeeeee............eeeeeeee
  `,
);

/** Lid lowered most of the way: sleepy and down. 28 x 5. */
export const LID_LOW = part(
  5,
  13,
  `
    ssssssss............ssssssss
    ssssssss............ssssssss
    ssssssss............ssssssss
    ssssssss............ssssssss
    eeeeeeee............eeeeeeee
  `,
);

/** A wet lower rim under each eye: sad. 26 x 1. */
export const WET = part(
  6,
  21,
  `
    BwBBBB..............BwBBBB
  `,
);

/** Tears running down both cheeks: cry. 28 x 8. */
export const TEARS = part(
  5,
  20,
  `
    .BB......................BB.
    .Bb......................bB.
    .BB......................BB.
    BBb......................bBB
    BwB......................BwB
    BBb......................bBB
    BBb......................bBB
    .b........................b.
  `,
);

/** Brows: soft, the resting brow. 28 x 2. */
export const BROWS_SOFT = part(
  5,
  9,
  `
    ..#####..............#####..
    .##......................##.
  `,
);

/** Brows: flat and heavy. 28 x 2. */
export const BROWS_FLAT = part(
  5,
  10,
  `
    .######..............######.
    .######..............######.
  `,
);

/** Brows: raised. 28 x 2. */
export const BROWS_HIGH = part(
  5,
  7,
  `
    ..####................####..
    .######..............######.
  `,
);

/** Brows: sad, inner ends up. 28 x 4. */
export const BROWS_SAD = part(
  5,
  8,
  `
    .....###............###.....
    ...#####............#####...
    .####..................####.
    ##........................##
  `,
);

/** Brows: one flat, one raised. 28 x 4. */
export const BROWS_SMUG = part(
  5,
  7,
  `
    ......................####..
    .....................######.
    .######.............##......
    .######.....................
  `,
);

/** Mouth: small smile. 6 x 2. */
export const MOUTH_SMILE = part(
  16,
  23,
  `
    #....#
    .####.
  `,
);

/** Mouth: open grin with teeth and tongue. 8 x 5. */
export const MOUTH_GRIN = part(
  15,
  22,
  `
    eeeeeeee
    ewwwwwwe
    eeeeeeee
    .eeppee.
    ..eeee..
  `,
);

/** Mouth: frown. 6 x 2. */
export const MOUTH_FROWN = part(
  16,
  23,
  `
    .####.
    #....#
  `,
);

/** Mouth: wailing. 8 x 5. */
export const MOUTH_WAIL = part(
  15,
  22,
  `
    ..eeee..
    .eeeeee.
    eeeeeeee
    eeppppee
    eppppppe
  `,
);

/** Mouth: wobbly. 8 x 2. */
export const MOUTH_WAVY = part(
  15,
  23,
  `
    .##..##.
    #..##..#
  `,
);

/** Mouth: a round o. 4 x 5. */
export const MOUTH_O = part(
  17,
  22,
  `
    .ee.
    eeee
    eeee
    eeee
    .ee.
  `,
);

/** Mouth: smirk, up on one side. 7 x 3. */
export const MOUTH_SMIRK = part(
  16,
  22,
  `
    ......#
    .....#.
    #####..
  `,
);

/** Mouth: a small yawn. 4 x 3. */
export const MOUTH_YAWN = part(
  17,
  23,
  `
    .ee.
    eppe
    .ee.
  `,
);

/** Mouth: flat. 6 x 1. */
export const MOUTH_FLAT = part(
  16,
  24,
  `
    ######
  `,
);

/** Mouth: chewing, shut. 8 x 1. */
export const MOUTH_CHEW_A = part(
  15,
  23,
  `
    ########
  `,
);

/** Mouth: chewing, half open. 6 x 3. */
export const MOUTH_CHEW_B = part(
  16,
  22,
  `
    .####.
    #epp##
    .####.
  `,
);

/** Cheeks. 34 x 2. */
export const CHEEKS = part(
  2,
  21,
  `
    .***..........................***.
    *****........................*****
  `,
);

/** Cheeks under glasses: below the frame. 30 x 2. */
export const CHEEKS_LOW = part(
  4,
  25,
  `
    .***......................***.
    *****....................*****
  `,
);

/** Cheeks, glowing: love. 34 x 3. */
export const CHEEKS_BIG = part(
  2,
  21,
  `
    .****........................****.
    ******......................******
    .****........................****.
  `,
);

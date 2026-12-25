// The close-up face, drawn at double size: glossy eyes with a lid crease,
// a coloured iris and a lit lower rim, thick brows and the mouths. A face
// part without an entry here is the small part doubled (draw/closeup.ts).
// Offsets are from the top left corner of the head at double size.

import { part } from "../sprite.ts";

/** Eyes: round and glossy. 56 x 22. */
export const BIG_EYES_ROUND = part(
  10,
  22,
  `
    ...zzzzzzzzzz..............................zzzzzzzzzz...
    .zz..........zz..........................zz..........zz.
    z..............z........................z..............z
    ........................................................
    .....eeeeee..................................eeeeee.....
    ...eeeeeeeeee..............................eeeeeeeeee...
    ..eeeeeeeeeeee............................eeeeeeeeeeee..
    .eeeeeeeeeeeeee..........................eeeeeeeeeeeeee.
    .eewwwweeeeeeee..........................eewwwweeeeeeee.
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eeewwwweeeeee@ee........................eeewwwweeeeee@ee
    eeeeeeeeeeee@@@e........................eeeeeeeeeeee@@@e
    eeeeeeeeee@@@@@e........................eeeeeeeeee@@@@@e
    eeee@@@@@@@@@@@e........................eeee@@@@@@@@@@@e
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    ..ee@@@@@@@@ee............................ee@@@@@@@@ee..
    ...eeeeeeeeee..............................eeeeeeeeee...
    ........................................................
    ...SSSSSSSSSS..............................SSSSSSSSSS...
  `,
);

/** Eyes: round under a straight, relaxed lid. 56 x 18. */
export const BIG_EYES_RELAXED = part(
  10,
  26,
  `
    ssssssssssssssss........................ssssssssssssssss
    ssssssssssssssss........................ssssssssssssssss
    zzzzzzzzzzzzzzzz........................zzzzzzzzzzzzzzzz
    eeeeeeeeeeeeeeee........................eeeeeeeeeeeeeeee
    eeeeeeeeeeeeeeee........................eeeeeeeeeeeeeeee
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eewwwwwweeeeeeee........................eewwwwwweeeeeeee
    eeewwwweeeeee@ee........................eeewwwweeeeee@ee
    eeeeeeeeeeee@@@e........................eeeeeeeeeeee@@@e
    eeeeeeeeee@@@@@e........................eeeeeeeeee@@@@@e
    eeee@@@@@@@@@@@e........................eeee@@@@@@@@@@@e
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    ..ee@@@@@@@@ee............................ee@@@@@@@@ee..
    ...eeeeeeeeee..............................eeeeeeeeee...
    ........................................................
    ...SSSSSSSSSS..............................SSSSSSSSSS...
  `,
);

/** Eyes: a low oval. 56 x 18. */
export const BIG_EYES_OVAL = part(
  10,
  26,
  `
    ...zzzzzzzzzz..............................zzzzzzzzzz...
    .zz..........zz..........................zz..........zz.
    z..............z........................z..............z
    ........................................................
    ....eeeeeeee................................eeeeeeee....
    ..eeeeeeeeeeee............................eeeeeeeeeeee..
    eeeeeeeeeeeeeeee........................eeeeeeeeeeeeeeee
    eewwwwweeeeeeeee........................eewwwwweeeeeeeee
    eewwwwweeeee@@ee........................eewwwwweeeee@@ee
    eewwwwweee@@@@@e........................eewwwwweee@@@@@e
    eeewwwee@@@@@@@e........................eeewwwee@@@@@@@e
    eeee@@@@@@@@@@@e........................eeee@@@@@@@@@@@e
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    .ee@@@@@@@@@wwe..........................ee@@@@@@@@@wwe.
    ..ee@@@@@@@@ee............................ee@@@@@@@@ee..
    ...eeeeeeeeee..............................eeeeeeeeee...
    ........................................................
    ...SSSSSSSSSS..............................SSSSSSSSSS...
  `,
);

/** Eyes: small. 52 x 15. */
export const BIG_EYES_SMALL = part(
  12,
  27,
  `
    ..zzzzzzzz................................zzzzzzzz..
    zz........zz............................zz........zz
    ....................................................
    ...eeeeee..................................eeeeee...
    .eeeeeeeeee..............................eeeeeeeeee.
    .ewwwweeeee..............................ewwwweeeee.
    eewwwwweeeee............................eewwwwweeeee
    eewwwwweeeee............................eewwwwweeeee
    eewwwwweeeee............................eewwwwweeeee
    eeewwweee@ee............................eeewwweee@ee
    eeeeeee@@@@e............................eeeeeee@@@@e
    eee@@@@@@@@e............................eee@@@@@@@@e
    .ee@@@@@wwe..............................ee@@@@@wwe.
    .ee@@@@@wwe..............................ee@@@@@wwe.
    ...eeeeee..................................eeeeee...
  `,
);

/** Eyes shut in two arcs: happy. 56 x 9. */
export const BIG_EYES_HAPPY = part(
  10,
  28,
  `
    ....eeeeeeee................................eeeeeeee....
    ..eeeeeeeeeeee............................eeeeeeeeeeee..
    .eeeeeeeeeeeeee..........................eeeeeeeeeeeeee.
    eeeee......eeeee........................eeeee......eeeee
    eeee........eeee........................eeee........eeee
    eee..........eee........................eee..........eee
    eee..........eee........................eee..........eee
    ee............ee........................ee............ee
    ee............ee........................ee............ee
  `,
);

/** Heart eyes: love. 56 x 14. */
export const BIG_EYES_LOVE = part(
  10,
  28,
  `
    ..rrrr....rrrr............................rrrr....rrrr..
    .rrrrrr..rrrrrr..........................rrrrrr..rrrrrr.
    rrwwrrrrrrrrrrrr........................rrwwrrrrrrrrrrrr
    rwwPrrrrrrrrrrrr........................rwwPrrrrrrrrrrrr
    rwPrrrrrrrrrrrrr........................rwPrrrrrrrrrrrrr
    rrrrrrrrrrrrrrrr........................rrrrrrrrrrrrrrrr
    rrrrrrrrrrrrrrRr........................rrrrrrrrrrrrrrRr
    .rrrrrrrrrrrrRR..........................rrrrrrrrrrrrRR.
    ..rrrrrrrrrrRR............................rrrrrrrrrrRR..
    ...rrrrrrrrRR..............................rrrrrrrrRR...
    ....rrrrrrRR................................rrrrrrRR....
    .....rrrrRR..................................rrrrRR.....
    ......rrRR....................................rrRR......
    .......RR......................................RR.......
  `,
);

/** Wide eyes with small pupils: shock. 56 x 16. */
export const BIG_EYES_SHOCK = part(
  10,
  26,
  `
    .....eeeeee..................................eeeeee.....
    ...eeeeeeeeee..............................eeeeeeeeee...
    ..eewwwwwwwwee............................eewwwwwwwwee..
    .eewwwwwwwwwwee..........................eewwwwwwwwwwee.
    .ewwwwwwwwwwwwe..........................ewwwwwwwwwwwwe.
    eewwwwwwwwwwwwee........................eewwwwwwwwwwwwee
    eewwwww@@wwwwwee........................eewwwww@@wwwwwee
    eewwww@ee@wwwwee........................eewwww@ee@wwwwee
    eewwww@ee@wwwwee........................eewwww@ee@wwwwee
    eewwwww@@wwwwwee........................eewwwww@@wwwwwee
    eewwwwwwwwwwwwee........................eewwwwwwwwwwwwee
    .ewwwwwwwwwwwwe..........................ewwwwwwwwwwwwe.
    .eewwwwwwwwwwee..........................eewwwwwwwwwwee.
    ..eewwwwwwwwee............................eewwwwwwwwee..
    ...eeeeeeeeee..............................eeeeeeeeee...
    .....eeeeee..................................eeeeee.....
  `,
);

/** A wet lower rim under each eye: sad. 52 x 2. */
export const BIG_WET = part(
  12,
  42,
  `
    BBwwBBBBBBBB............................BBwwBBBBBBBB
    .BBBBBBBBBB..............................BBBBBBBBBB.
  `,
);

/** Brows: soft, the resting brow. 56 x 4. */
export const BIG_BROWS_SOFT = part(
  10,
  17,
  `
    .....#########............................#########.....
    ..#############..........................#############..
    .######..........................................######.
    ###..................................................###
  `,
);

/** Brows: raised. 54 x 3. */
export const BIG_BROWS_HIGH = part(
  11,
  13,
  `
    ...########................................########...
    .############............................############.
    ####......####..........................####......####
  `,
);

/** Brows: sad, inner ends up. 58 x 8. */
export const BIG_BROWS_SAD = part(
  9,
  14,
  `
    ...........####............................####...........
    .........#######..........................#######.........
    .......########............................########.......
    .....########................................########.....
    ...#######......................................#######...
    .#######..........................................#######.
    #####................................................#####
    ###....................................................###
  `,
);

/** Brows: flat and heavy. 54 x 3. */
export const BIG_BROWS_FLAT = part(
  11,
  19,
  `
    .############............................############.
    ##############..........................##############
    .############............................############.
  `,
);

/** Brows: one flat, one raised. 54 x 10. */
export const BIG_BROWS_SMUG = part(
  11,
  12,
  `
    ...........................................########...
    .........................................############.
    ........................................####......####
    ......................................................
    ......................................................
    ......................................................
    ......................................................
    .############.........................................
    ##############........................................
    .############.........................................
  `,
);

/** Mouth: small smile. 12 x 4. */
export const BIG_MOUTH_SMILE = part(
  32,
  46,
  `
    ##........##
    ###......###
    .##########.
    ..########..
  `,
);

/** Mouth: frown. 12 x 4. */
export const BIG_MOUTH_FROWN = part(
  32,
  46,
  `
    ..########..
    .##########.
    ###......###
    ##........##
  `,
);

/** Mouth: open grin with teeth and tongue. 16 x 9. */
export const BIG_MOUTH_GRIN = part(
  30,
  44,
  `
    eeeeeeeeeeeeeeee
    eewwwwwwwwwwwwee
    eewwwwwwwwwwwwee
    .eeeeeeeeeeeeee.
    .eeeeeeeeeeeeee.
    ..eeeppppppeee..
    ..eeppPPppppee..
    ...eeppppppee...
    ....eeeeeeee....
  `,
);

/** Mouth: wailing. 16 x 10. */
export const BIG_MOUTH_WAIL = part(
  30,
  44,
  `
    ....eeeeeeee....
    ..eeeeeeeeeeee..
    .eeeeeeeeeeeeee.
    .eeeeeeeeeeeeee.
    eeeeeeeeeeeeeeee
    eeeeeppppppeeeee
    eeeppppppppppeee
    eeppppPPPPppppee
    eeppppppppppppee
    .eeppppppppppee.
  `,
);

/** Mouth: a round o. 8 x 10. */
export const BIG_MOUTH_O = part(
  34,
  44,
  `
    ..eeee..
    .eeeeee.
    eeeeeeee
    eeeeeeee
    eeeeeeee
    eeeeeeee
    eeeppeee
    eeppppee
    .eeeeee.
    ..eeee..
  `,
);

/** Mouth: flat. 12 x 2. */
export const BIG_MOUTH_FLAT = part(
  32,
  48,
  `
    .##########.
    ############
  `,
);

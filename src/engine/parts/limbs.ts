// Arms, one sprite per pose and sleeve length. Each is the arm on the
// screen's right, hung from the slim build's shoulder; bodies.ts moves it
// to the build's own shoulder and mirrors it for the other side. Offsets
// are from the top left corner of the head.

import { part } from "../sprite.ts";

/** Arm at rest, a little out from the body (short sleeve). 12 x 14. */
export const ARM_DOWN_SHORT = part(
  25,
  30,
  `
    .ttttt......
    .ttttt......
    ytttttt.....
    .ytttttt....
    .yyttttt....
    ..yyttyys...
    ..yytyysss..
    ...yysssss..
    ....zzsssss.
    ....zzssssss
    .....zzsssss
    ......zzssss
    ......zzzsss
    .......zzzs.
  `,
);

/** Arm at rest, a little out from the body (long sleeve). 12 x 14. */
export const ARM_DOWN_LONG = part(
  25,
  30,
  `
    .ttttt......
    .ttttt......
    ytttttt.....
    .ytttttt....
    .yyttttt....
    ..yyttttt...
    ..yytttttt..
    ...yytttty..
    ....yytyyss.
    ....yyysssss
    .....yzsssss
    ......zzssss
    ......zzzsss
    .......zzzs.
  `,
);

/** Arm raised, clear of the head: a cheer (short sleeve). 25 x 16. */
export const ARM_UP_SHORT = part(
  25,
  20,
  `
    ...................ssss..
    ..................ssssss.
    ..................ssssss.
    .................ssssssss
    ................ssssssss.
    ...............sssssssss.
    ..............sssssssss..
    .............ssssssss....
    ............sssssssss....
    .....tttttttssssssss.....
    .tttttttttttyssssss......
    .ttttttttttttyssss.......
    ytttttttttttttyss........
    .yttttttttttttty.........
    .yyttttyyyyyytt..........
    ...yyyy..................
  `,
);

/** Arm raised, clear of the head: a cheer (long sleeve). 25 x 16. */
export const ARM_UP_LONG = part(
  25,
  20,
  `
    ...................ssss..
    ..................ssssss.
    ..................ssssss.
    .................ssssssss
    ................tyysssss.
    ...............tttyyssss.
    ..............ttttttyss..
    .............tttttttt....
    ............ttttttttt....
    .....ttttttttttttttt.....
    .tttttttttttttttttt......
    .ttttttttttttttttt.......
    ytttttttttttttttt........
    .ytttttttttttttt.........
    .yyttttyyyyyytt..........
    ...yyyy..................
  `,
);

/** Forearm out to the side: the hand offers a prop (short sleeve). 19 x 9. */
export const ARM_HOLD_SHORT = part(
  25,
  30,
  `
    .ttttt.............
    .ttttttt...........
    yttttttttty...ssss.
    .ytttttttysssssssss
    .yyytttttysssssssss
    ...yyyttyssssssssss
    .....yyyyssssssssss
    .......yzzsssssssss
    .........zzzzzzzzs.
  `,
);

/** Forearm out to the side: the hand offers a prop (long sleeve). 19 x 9. */
export const ARM_HOLD_LONG = part(
  25,
  30,
  `
    .ttttt.............
    .ttttttt...........
    ytttttttttt...ssss.
    .ytttttttttttysssss
    .yyytttttttttysssss
    ...yyytttttttysssss
    .....yyytttttysssss
    .......yyytttysssss
    .........yyyyyzzzs.
  `,
);

/** Arm swung forward: the leading arm of a step (short sleeve). 16 x 12. */
export const ARM_SWING_SHORT = part(
  25,
  30,
  `
    .ttttt..........
    .tttttt.........
    ytttttttt.......
    .yttttttys......
    .yyytttyysss....
    ..yyyttyssssss..
    ....yyyssssssss.
    .....yyzssssssss
    .......zzzssssss
    ........zzzsssss
    .........zzzsss.
    ...........zzs..
  `,
);

/** Arm swung forward: the leading arm of a step (long sleeve). 16 x 12. */
export const ARM_SWING_LONG = part(
  25,
  30,
  `
    .ttttt..........
    .tttttt.........
    ytttttttt.......
    .ytttttttt......
    .yyyttttttty....
    ..yyytttttysss..
    ....yyytttyssss.
    .....yyytyssssss
    .......yyzssssss
    ........yzzsssss
    .........zzzsss.
    ...........zzs..
  `,
);

/** Arm tucked back: the trailing arm of a step (short sleeve). 10 x 15. */
export const ARM_BACK_SHORT = part(
  25,
  30,
  `
    .ttttt....
    .ttttt....
    ytttttt...
    .yttttt...
    .yytttt...
    .yytttty..
    ..ytyyys..
    ..yyssss..
    ..zzsssss.
    ...zsssss.
    ...zzsssss
    ...zzsssss
    ...zzzssss
    ....zzzsss
    .....zzzs.
  `,
);

/** Arm tucked back: the trailing arm of a step (long sleeve). 10 x 15. */
export const ARM_BACK_LONG = part(
  25,
  30,
  `
    .ttttt....
    .ttttt....
    ytttttt...
    .yttttt...
    .yytttt...
    .yyttttt..
    ..yttttt..
    ..yytttt..
    ..yyttyyy.
    ...yyysss.
    ...zzsssss
    ...zzsssss
    ...zzzssss
    ....zzzsss
    .....zzzs.
  `,
);

/** Arm straight out (short sleeve). 21 x 8. */
export const ARM_SIDE_SHORT = part(
  25,
  28,
  `
    .................s...
    .....ttttyssssssssss.
    .ttttttttysssssssssss
    .ttttttttysssssssssss
    ytttttttttyssssssssss
    .yttttttttyssssssssss
    .yyttttyyyyzzzzzzzss.
    ...yyyy..........z...
  `,
);

/** Arm straight out (long sleeve). 21 x 8. */
export const ARM_SIDE_LONG = part(
  25,
  28,
  `
    .................s...
    .....tttttttttysssss.
    .tttttttttttttyssssss
    .tttttttttttttyssssss
    ytttttttttttttyssssss
    .yttttttttttttyssssss
    .yyttttyyyyyyyyzzzss.
    ...yyyy..........z...
  `,
);

/** Hand on the hip (short sleeve). 14 x 14. */
export const ARM_HIP_SHORT = part(
  25,
  30,
  `
    .ttttt........
    .tttttttt.....
    ytttttttttt...
    .yttttttttyss.
    .yyyttttttysss
    ...yyytttyysss
    .....yyyysssss
    .....sssssssss
    ....sssssssss.
    ...sssssssss..
    ...zzssssss...
    ...zzzssss....
    ....zzzsss....
    .....zzzs.....
  `,
);

/** Hand on the hip (long sleeve). 14 x 14. */
export const ARM_HIP_LONG = part(
  25,
  30,
  `
    .ttttt........
    .tttttttt.....
    ytttttttttt...
    .yttttttttttt.
    .yyytttttttttt
    ...yyytttttttt
    .....yyyyttttt
    .....ssytttttt
    ....ssssytttt.
    ...ssssssytt..
    ...zzsssssy...
    ...zzzssss....
    ....zzzsss....
    .....zzzs.....
  `,
);

/** Hand resting on top of a wheel rim (short sleeve). 19 x 9. */
export const ARM_RIM_SHORT = part(
  25,
  29,
  `
    ....tttttyss.......
    .ttttttttyssss.....
    .ttttttttyssssss...
    yttttttttyssssssss.
    .ytttttttyssssssss.
    .yyttttyyyzzsssssss
    ...yyy....zzzzsssss
    ............zzzsss.
    .............zzzs..
  `,
);

/** Hand resting on top of a wheel rim (long sleeve). 19 x 9. */
export const ARM_RIM_LONG = part(
  25,
  29,
  `
    ....tttttttt.......
    .ttttttttttttt.....
    .ttttttttttttyss...
    yttttttttttttyssss.
    .yttttttttttysssss.
    .yyttttyyyyyyssssss
    ...yyy....yyzzsssss
    ............zzzsss.
    .............zzzs..
  `,
);

/** Hand low on the rim: the end of a push (short sleeve). 19 x 13. */
export const ARM_PUSH_SHORT = part(
  25,
  30,
  `
    .ttttttttt.........
    .tttttttttyyy......
    ytttttttttyyss.....
    .yttttttttyssss....
    .yyyytttttssssss...
    ...yyyyyyyzssssss..
    .........zzsssssss.
    ..........zzsssssss
    ...........zzssssss
    ............zzsssss
    .............zzssss
    .............zzzsss
    ...............zz..
  `,
);

/** Hand low on the rim: the end of a push (long sleeve). 19 x 13. */
export const ARM_PUSH_LONG = part(
  25,
  30,
  `
    .ttttttttt.........
    .tttttttttttt......
    yttttttttttttt.....
    .yttttttttttttt....
    .yyyyttttttttttt...
    ...yyyyyyyyttttyy..
    .........yytttysss.
    ..........yytysssss
    ...........yyssssss
    ............yzsssss
    .............zzssss
    .............zzzsss
    ...............zz..
  `,
);

/** Arm thrown out over the wheel, forearm hanging: flopped back in the chair (short sleeve). 23 x 14. */
export const ARM_DANGLE_SHORT = part(
  25,
  28,
  `
    .............ss........
    ....ttttttttysss.......
    .tttttttttttyssss......
    .tttttttttttysssss.....
    ytttttttttttysssss.....
    .ytttttttttttzsssss....
    .yytttyyyyyyyzssssss...
    ...yy........zzssssss..
    ..............zzssssss.
    ..............zzssssss.
    ...............zzssssss
    ................zzsssss
    ................zzzsss.
    .................zzzss.
  `,
);

/** Arm thrown out over the wheel, forearm hanging: flopped back in the chair (long sleeve). 23 x 14. */
export const ARM_DANGLE_LONG = part(
  25,
  28,
  `
    .............tt........
    ....tttttttttttt.......
    .tttttttttttttttt......
    .ttttttttttttttttt.....
    yttttttttttttttttt.....
    .ytttttttttttyttttt....
    .yytttyyyyyyyytttttt...
    ...yy........yyttttys..
    ..............yytyysss.
    ..............yyysssss.
    ...............yzssssss
    ................zzsssss
    ................zzzsss.
    .................zzzss.
  `,
);

/** Arm flung out: a sprawl on the floor (short sleeve). 21 x 10. */
export const ARM_FLOP_SHORT = part(
  25,
  26,
  `
    ................sss..
    .............sssssss.
    ........tysssssssssss
    ...ttttttysssssssssss
    .ttttttttysssssssssss
    .tttttttttyssssssssss
    ytttttttttyssssszzzs.
    .yttttttttyszz.......
    .yyttttyy............
    ...yy................
  `,
);

/** Arm flung out: a sprawl on the floor (long sleeve). 21 x 10. */
export const ARM_FLOP_LONG = part(
  25,
  26,
  `
    ................sss..
    .............tysssss.
    ........ttttttyssssss
    ...tttttttttttyssssss
    .ttttttttttttttssssss
    .ttttttttttttttysssss
    yttttttttttttttyzzzs.
    .yttttttttttyy.......
    .yyttttyy............
    ...yy................
  `,
);

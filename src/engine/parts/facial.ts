// Facial hair, in the hair colour. A beard follows the jaw inside the
// head's outline and leaves the ears and the mouth free; the moustache
// sits clear above the mouth, with ends that droop past it. Stubble is
// sparse dots in the skin tone's line colour, so it shows on
// every tone and on fur and leaves. Offsets are from the top left corner of the head.

import { part } from "../sprite.ts";

/** Moustache: a thick bar above the mouth, its ends drooping past the corners. 14 x 5. */
export const MOUSTACHE = part(
  12,
  19,
  `
    ..HHHH..HHHH..
    .Hhhhhhhhhhhhj
    Hhhhhhjjhhhhhj
    hhj........hhj
    .j..........j.
  `,
);

/** Full beard: from the sideburns over the cheeks to below the chin, moustache joined. 38 x 20. */
export const BEARD_FULL = part(
  0,
  15,
  `
    Hj..................................hj
    Hhj................................hhj
    Hhj................................hhj
    Hhhj..............................hhhj
    Hhhhj............................hhhhj
    Hhhhhj......HHHHH....HHHHH......hhhhhj
    Hhhhhhhj..HHhhhhhHHHHhhhhhhj..hhhhhhjj
    .Hhhhhhhhhhhhhjj.......jhhhhhhhhhhhjj.
    .Hhhhhhhhhhhhhj........jhhhhhhhhhhhjj.
    ..HhhhhhHhhhhhj........jhhhhhHhhhhjj..
    ..HhhhhhHhhhhhj........jhhhhhHhhhhjj..
    ...HhhhhhhhhhhhHHHHHHHHhhhhhhhhhhjj...
    ...Hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhjj...
    ....HhhhHhhhhhhhHhhhhhHhhhhhhHhhjj....
    ....HhhhHhhhhhhhHhhhhhHhhhhhhHhhjj....
    .....Hhhhhhhhhhhhhhhhhhhhhhhhhhjj.....
    ......jhhhhhhhhhhhhhhhhhhhhhhhjj......
    ........jjhhhhhHhhhhhHhhhhhhjj........
    ..........jjjhhhhhhhhhhhhjjj..........
    .............jjjjjjjjjjjj.............
  `,
);

/** Short beard: filled along the jaw and the chin, moustache joined. 38 x 13. */
export const BEARD_SHORT = part(
  0,
  19,
  `
    Hj..................................hj
    Hj..................................hj
    Hhj.........HHHHH....HHHHH.........hhj
    .hhj.......HhhhhhHHHHhhhhhj.......hhj.
    .Hhhj......Hhhj........jhhj......hhhj.
    ..hhhhj....Hhhj........jhhj....hhhhj..
    ..HhhhhhHHHhhhj........jhhhhhhhhhhjj..
    ...HhhhhhhhhhhhHHHHHHHHhhhhhhhhhhjj...
    ....Hhhhhhhhhhhhhhhhhhhhhhhhhhhhjj....
    .....HhhhHhhhhhhhHhhhhhhhHhhhhjj......
    ......jhhhhhhhhhhhhhhhhhhhhhhjjj......
    ........jjjhhhhhhhhhhhhhhjjjjj........
    ............jjjjjjjjjjjjjj............
  `,
);

/** Stubble: sparse dots on jaw and lip. 38 x 12. */
export const STUBBLE = part(
  0,
  19,
  `
    ..#...................................
    ............#...#...#...#...........#.
    ..#...........#...#...#...........#...
    ....#.................................
    ..#...............................#...
    ....#...........................#.....
    ......#.......................#...#...
    ....#...#...#...#...#...#...#...#.....
    ......#...#...#...#...#...#...#.......
    ........#...#...#...#...#...#.........
    ..........#...#...#...#...#...#.......
    ............#...#...#...#...#.........
  `,
);

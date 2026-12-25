// Hair: afro puffs and two braids. Back is drawn behind head and body,
// mid over the shoulders, front over the face.
// Offsets are from the top left corner of the head.

import { part } from "../sprite.ts";

/** Two afro puffs, behind the head. 54 x 18. */
export const PUFFS_BACK = part(
  -8,
  -11,
  `
    .........HH..................................HH.......
    ....HHH.HHhh............................HHH.HHhh......
    ....HhhhHhhhh...........................HhhhHhhhh.....
    ...HHhhhHHhhhhjj.......................HHhhhHHhhhhjj..
    ..HHjhhhhhjhhhjj......................HHjhhhhhjhhhjj..
    .HHhhhhhhhhhhhhj.....................HHhhhhhhhhhhhhj..
    .Hhhhhhhhhhhhhhh.....................Hhhhhhhhhhhhhhh..
    .HhhhHHhhhhHHhhhj....................HhhhHHhhhhHHhhhj.
    .Hhhhhhjhhhhhjhjjj...................Hhhhhhjhhhhhjhjjj
    .Hhhhhhhhhhhhhjjjj...................Hhhhhhhhhhhhhjjjj
    .Hhhhhhhhhhhhhjjj....................Hhhhhhhhhhhhhjjj.
    HHHHhhhhHHhhhhjj....................HHHHhhhhHHhhhhjj..
    .hhhjhhhhhjhhhjj.....................hhhjhhhhhjhhhjj..
    ..hhhhhhhhhhhjjj......................hhhhhhhhhhhjjj..
    ...hhjhhhhjjjjjj.......................hhjhhhhjjjjjj..
    ...jjjjhhjjjjjj........................jjjjhhjjjjjj...
    ....jjj.jjjj............................jjj.jjjj......
    .........jj..................................jj.......
  `,
);

/** Afro puffs: the parted cap and the two ties. 38 x 14. */
export const PUFFS_FRONT = part(
  0,
  -1,
  `
    ............HHHHHHjjHHHHHH............
    ....22..HHHHHhhhhhjjhhhhhjhHHH..22....
    ....12HHHhhhhjhhhhjjhhhhjhhhhhjH12....
    .....HHhjhhhhjhhhhjjhhhhjhhhhjhhh.....
    ....HHhhjhhhhhjhhhjjhhhjhhhhhjhhhh....
    ...HHhhhhjhhhhhhhhjjhhhhhhhhjhhhhhj...
    ..HHjhhhhhhhhhhjjjjjjhhhhhhhhhhhhjhj..
    ..Hhjhhhhhjjjjjj%%%%%%jjjjhhhhhhhjhh..
    .HHhhjjjjjj%%%%%......%%%%%jjjjhjhhhj.
    .Hjjjj%%%%%................%%%%%jjhhh.
    Hjj%%%..........................%%%hhj
    jj%................................%hj
    j%..................................%j
    j....................................j
  `,
);

/** Two braids: the parted cap. 42 x 16. */
export const BRAIDS_FRONT = part(
  -2,
  -2,
  `
    .............HHHHHHHjjHHHHHHH.............
    .........HHHHHhhhhjjjjjjhhhhhhHHH.........
    .......HHHhhhhhhjjjhjjhjjjhhhhhhhhH.......
    ......HHhhhhhjjjjhhhjjhhhjjjjhhhhhhh......
    .....HHhhhhjjjhhjhhhjjhhhhjhjjjhhhhhh.....
    ....HHhhhhjhjhhjhhhhjjhhhhjhhjhjhhhhhh....
    ...HHhhhhjhhjhhjhhhhjjhhhhhjhhjhjhhhhhh...
    ..HHhhhhjhhjhhhhjjjjjjjjhhhhhhhjhjhhhhhj..
    ..Hhhhhhjhjhhjjjj%%%%%%%%jjhhhhhjhjhhhhh..
    .HHhhhhjhjjjjj%%%........%%%jjjhhhhjhhhhj.
    .Hhhhhjjjj%%%%..............%%%%jjhhjhhhh.
    HHhhjjj%%%......................%%%jhjhhhj
    Hhhjj%%............................%%hhhhj
    Hhjj%................................%hhhj
    Hjj%..................................%hhj
    jj......................................jj
  `,
);

/** Two braids with ties, over the shoulders. 49 x 34. */
export const BRAIDS_MID = part(
  -6,
  11,
  `
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .HHh.........................................HHh.
    Hhhhj.......................................Hhhhj
    hhhjj.......................................hhhjj
    .hjj.........................................hjj.
    .212.........................................212.
    .232.........................................232.
    .hHh.........................................hHh.
    hHhhj.......................................hHhhj
    .hhj.........................................hhj.
    ..j...........................................j..
  `,
);

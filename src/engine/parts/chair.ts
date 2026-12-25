// The wheelchair, seen from the front: two big side wheels with hand rims
// in the gear colour, a backrest with push handles behind the shoulders,
// and the frame with casters and a footplate. The wheel is the one on the
// screen's right (bodies.ts mirrors it); the two wheels are the two steps
// of its turn. Offsets are from the top left corner of the head.

import { part } from "../sprite.ts";

/** Wheel, spokes upright. 13 x 28. */
export const WHEEL_A = part(
  34,
  30,
  `
    .....KKK.....
    ....K111K....
    ...K12K22K...
    ..K12dKd22k..
    ..K1ddKdd2k..
    .KK1ddKdd2kk.
    .K1dddKddd2k.
    .K1dddKddd2k.
    .K1dddKddd2k.
    KK1dddKddd2kk
    K12dddKddd23k
    K1ddddKdddd3k
    K1dddGGGddd3k
    K1gKKKGKKKg3k
    K1gKKKGKKKg3k
    K1dddGGGddd3k
    K1ddddKdddd3k
    K12dddKddd23k
    KK2dddKddd3kk
    .K2dddKddd3k.
    .K2dddKddd3k.
    .K2dddKddd3k.
    .KK2ddKdd3kk.
    ..K2ddKdd3k..
    ..K22dKd33k..
    ...k22K33k...
    ....k333k....
    .....kkk.....
  `,
);

/** Wheel, spokes on the slant: the other step of a turn. 13 x 28. */
export const WHEEL_B = part(
  34,
  30,
  `
    .....KKK.....
    ....K111K....
    ...K12d22K...
    ..K12ddd22k..
    ..K1ddddd2k..
    .KK1ddddd2kk.
    .K1ddddddd2k.
    .K1KdddddK2k.
    .K1KdddddK2k.
    KK1dKdddKd2kk
    K12dKdddKd23k
    K1dddKdKddd3k
    K1dddGGGddd3k
    K1ddddGdddd3k
    K1ddddGdddd3k
    K1dddGGGddd3k
    K1dddKdKddd3k
    K12dKdddKd23k
    KK2dKdddKd3kk
    .K2KdddddK3k.
    .K2KdddddK3k.
    .K2ddddddd3k.
    .KK2ddddd3kk.
    ..K2ddddd3k..
    ..K22ddd33k..
    ...k22d33k...
    ....k333k....
    .....kkk.....
  `,
);

/**
 * Backrest with a push handle at each top corner: the grips show beside
 * the chin, the cloth between the shoulders and the wheels. 42 x 22.
 */
export const CHAIR_BACKREST = part(
  -2,
  24,
  `
    .GGG..................................GGG.
    KKKKK................................KKKKK
    KKKKK................................KKKKK
    ..gG..................................gG..
    ..gGgggggggggggggggggggggggggggggggggggG..
    ..gGKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkkgG..
    ..gGKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkkgG..
    ..gGKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkkgG..
    ..gGKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkkgG..
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKkk....
    ....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....
    ....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....
  `,
);

/** Seat edge, down tubes, casters and the footplate. 32 x 10. */
export const CHAIR_FRAME = part(
  3,
  48,
  `
    ..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..
    ..kkkkkkkkkkkkkkkkkkkkkkkkkkkk..
    ....gG....................gG....
    ....gG....................gG....
    ....gG....................gG....
    ....gG....................gG....
    .KK.gG....................gG.KK.
    KkkKgG....................gGKkkK
    KkkKGGGGGGGGGGGGGGGGGGGGGGGGKkkK
    .KK.KKKKKKKKKKKKKKKKKKKKKKKK.KK.
  `,
);

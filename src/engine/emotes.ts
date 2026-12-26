// The small shapes that float around the pet and sit in the corners of a
// scene: what a face alone cannot say (a rain cloud, a drop of sweat, a
// note) and the meter icons. Scenes place them one at a
// time; particles.ts throws the moving ones. The legend is in sprite.ts.

import { sprite } from "./sprite.ts";
import type { SpriteFrame } from "./types.ts";

export const EMOTES = {
  /** A rain cloud for a sad head; the scene lets the drops fall. */
  cloud: sprite(`
    .....www........
    ...wwgggww.ww...
    ..wgggggggwggw..
    .wggggggggggggw.
    wgggggggggggggGw
    wggggggggggggGGG
    .GgggggggggGGGG.
    ..GGGGGGGGGGGG..
  `),
  drop: sprite(`
    .B.
    .B.
    wBb
    BBb
    .b.
  `),
  /** Sweat: a bigger drop with a highlight. */
  sweat: sprite(`
    ..B..
    ..B..
    .BBb.
    wBBBb
    BwBBb
    BBBBb
    .bbb.
  `),
  /** An exclamation mark with strokes as thick as the display font. */
  bang: sprite(`
    NNo
    nno
    nno
    nno
    nno
    nno
    .o.
    ...
    nno
    noo
  `),
  note: sprite(`
    ...wwww
    ...wwww
    ...w..w
    ...w..w
    ...w..w
    ...w..w
    .www..w
    wwww.ww
    wwwwwww
    .ww.ww.
  `),
  zed: sprite(`
    wwwwww
    wwwwww
    ...ww.
    ..ww..
    .ww...
    wwwwww
    wwwwww
  `),
  zedSmall: sprite(`
    wwww
    ..w.
    .w..
    wwww
  `),
  /** A four point twinkle, big and small. */
  spark: sprite(`
    ...w...
    ...w...
    ..www..
    wwwwwww
    ..www..
    ...w...
    ...w...
  `),
  sparkSmall: sprite(`
    .w.
    www
    .w.
  `),
  steam: sprite(`
    ..w..
    .w...
    .w...
    ..w..
    ...w.
    ...w.
    ..w..
    .w...
  `),
  /** A streak of rain, leaning the way the wind blows it. */
  rain: sprite(`
    .b
    .B
    B.
    B.
  `),
  /** Where a drop hits the floor, for one frame. */
  splash: sprite(`
    B...B
    .B.B.
  `),
  /** The marks that float around a pet at work; particles.ts tints them. */
  markOpen: sprite(`
    ..ww
    .w..
    .w..
    w...
    .w..
    .w..
    ..ww
  `),
  markClose: sprite(`
    ww..
    ..w.
    ..w.
    ...w
    ..w.
    ..w.
    ww..
  `),
  markSemi: sprite(`
    ww
    ww
    ..
    ww
    ww
    .w
    w.
  `),
  markHash: sprite(`
    .w.w.
    wwwww
    .w.w.
    wwwww
    .w.w.
  `),
  markTick: sprite(`
    ....w
    ...ww
    w.ww.
    www..
    .w...
  `),
  /** A puff of dust behind something that rolls or lands. */
  puff: sprite(`
    ..GG.g.
    .GGGGgg
    GGGGGGg
    .GG.GG.
  `),
  /** The meter icons, 7 x 7: fullness (an apple), affection, ego, battery. */
  iconFood: sprite(`
    ....f..
    ...f...
    .oo.rr.
    orrrrrR
    orrrrrR
    .rrrrR.
    ..rRR..
  `),
  iconLove: sprite(`
    .PP.pp.
    PppPppp
    PpppppR
    PpppppR
    .ppppR.
    ..ppR..
    ...R...
  `),
  iconEgo: sprite(`
    V..V..V
    V..V..v
    VV.V.vv
    VVVvvvv
    Vvvvvvv
    .......
    VvvvvvU
  `),
  iconPower: sprite(`
    ..ggg..
    .ggggG.
    .geeeG.
    .geeeG.
    .geeeG.
    .geeeG.
    .gGGGG.
  `),
  /** An open hand, for "rub here": small enough to fit beside any head. */
  hand: sprite(`
    ..wewew..
    ..wewewew
    ..wewewew
    w.wwwwwww
    wwwwwwwwg
    .wwwwwwwg
    .wwwwwwgg
    ..wwwwgg.
    ...gggg..
  `),
  /** The menu's "there is more this way" mark; mirrored for the left. */
  chevron: sprite(`
    gg...
    .gg..
    ..gg.
    ...gg
    ...gG
    ..gG.
    .gG..
    gG...
  `),
  /** A plug, for the flat battery screens. */
  plug: sprite(`
    .g..g.
    .g..g.
    gggggg
    gggggG
    gggggG
    .gggG.
    ..gG..
    ..gG..
  `),
} as const satisfies Record<string, SpriteFrame>;

export type EmoteId = keyof typeof EMOTES;

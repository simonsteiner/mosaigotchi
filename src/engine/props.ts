// Everything on screen that is not the pet: snacks, gifts, gadgets, menu
// icons and the small shapes the particles use.

import { sprite } from "./sprite.ts";
import type { PropId, SpriteFrame } from "./types.ts";

export const PROPS: Readonly<Record<Exclude<PropId, "none">, SpriteFrame>> = {
  cheese: sprite(`
    ....yyy
    ..yyyyy
    yyyoyyy
    yoyyyyy
    yyyyyoy
  `),
  cookie: sprite(`
    .aaaa.
    aauaaa
    aaaaua
    auaaaa
    aaaaua
    .aaaa.
  `),
  noodles: sprite(`
    .y.y.y.
    yyyyyyy
    wwwwwww
    .wwwww.
    ..www..
  `),
  pickle: sprite(`
    .n.
    nnn
    nmn
    nnn
    nmn
    nnn
    .n.
  `),
  mug: sprite(`
    wwwww..
    wwwwwww
    wbbbw.w
    wwwwwww
    wwwww..
    .www...
  `),
  phone: sprite(`
    ggggg
    gbbbg
    gbbbg
    gbbbg
    gbbbg
    gbbbg
    ggggg
  `),
  laptop: sprite(`
    .gggggggggg.
    .gbbbbbbbbg.
    .gbbmbbbbbg.
    .gbbbbbmbbg.
    .gbbbbbbbbg.
    .gggggggggg.
    gggggggggggg
  `),
  laptopRed: sprite(`
    .gggggggggg.
    .grrrrrrrrg.
    .grrwrrwrrg.
    .grrrwwrrrg.
    .grrwrrwrrg.
    .gggggggggg.
    gggggggggggg
  `),
  rock: sprite(`
    ..ggg.
    .ggggg
    gggdgg
    gdgggg
    .gggg.
  `),
  bowl: sprite(`
    .oooooooooo.
    wwwwwwwwwwww
    wwwwwwwwwwww
    .wwwwwwwwww.
    ..wwwwwwww..
    ...wwwwww...
  `),
  suitcase: sprite(`
    ..gggg..
    ..g..g..
    vvvvvvvv
    vvvyyvvv
    vvvvvvvv
    vvvvvvvv
    .g....g.
  `),
  bubble: sprite(`
    ..wwwwwwwww..
    .w.........w.
    w...........w
    w...........w
    w...........w
    .w.........w.
    ..wwwwwwwww..
    .w...........
    w............
  `),
  bolt: sprite(`
    ...yy
    ..yy.
    .yy..
    yyyyy
    ..yy.
    .yy..
    yy...
  `),
  tumbleweed: sprite(`
    ..aaa..
    .a.a.a.
    a.a.a.a
    aa.a.aa
    a.a.a.a
    .a.a.a.
    ..aaa..
  `),
  bell: sprite(`
    ...y...
    ..yyy..
    .yyyyy.
    .yyyyy.
    .yyyyy.
    yyyyyyy
    ...o...
  `),
  speech: sprite(`
    .wwwwwww.
    wwwwwwwww
    wewwewwew
    wwwwwwwww
    .wwwwwww.
    ..ww.....
    .w.......
  `),
  heart: sprite(`
    .r.r.
    rrrrr
    rrrrr
    .rrr.
    ..r..
  `),
  heartSmall: sprite(`
    r.r
    rrr
    .r.
  `),
  star: sprite(`
    .y.
    yyy
    .y.
  `),
  shirt: sprite(`
    mm.mmm.mm
    mmmmmmmmm
    m.mmmmm.m
    ..mmmmm..
    ..mmmmm..
    ..mmmmm..
  `),
  arrow: sprite(`
    ..m..
    .mmm.
    mmmmm
    ..m..
    ..m..
  `),
};

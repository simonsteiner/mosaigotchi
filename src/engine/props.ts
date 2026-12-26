// Everything on screen that is not the pet and that a script can name:
// snacks, gifts, gadgets, the menu icons. Drawn for the 80 pixel screen
// like the pet itself: one flat body colour, a rim light towards the top
// left and a shade band towards the bottom right. The legend is in
// sprite.ts. The small floating shapes are in emotes.ts.

import { sprite } from "./sprite.ts";
import type { PropId, SpriteFrame } from "./types.ts";

/** The prop a script names; "none" when no sprite goes by that name. */
export function propId(name: string): PropId {
  return Object.hasOwn(PROPS, name) ? (name as PropId) : "none";
}

export const PROPS: Readonly<Record<Exclude<PropId, "none">, SpriteFrame>> = {
  // The apple is also the menu's FEED icon and, small, the fullness meter.
  apple: sprite(`
    ......ff....
    .....Jfff...
    .....J.f....
    ..rrrJ.rrr..
    .rooorrrrrr.
    rowrrrrrrrrR
    rowrrrrrrrrR
    rorrrrrrrrrR
    rrrrrrrrrrRR
    .rrrrrrrrrR.
    .rrrrrrrrRR.
    ..rRRR.RRR..
  `),
  cheese: sprite(`
    ............NN..
    .........NNNnnN.
    ......NNNnnnnnnN
    ...NNNnnnnnonnnn
    NNNnnnnnnnnnnnnn
    Nnnnnnnnnnnnnnno
    Nnnoonnnnnnnnnno
    Nnnoonnnnnonnnno
    Nnnnnnnnnooonnno
    Nnnnnnonnnonnnno
    Nnnnnnnnnnnnnnno
    .ooooooooooooooo
  `),
  cookie: sprite(`
    ....EEEEE....
    ..EEFFFFFFF..
    .EFFFFQFFFFF.
    .EFFFFFFFQFFI
    EFFQFFFFFFFFI
    EFFFFFFFFFFFI
    EFFFFFQQFFFFI
    EFFFFFQFFFQFI
    EFFFFFFFFFFFI
    .FFQFFFFFFFI.
    .FFFFFFQFFFI.
    ..IFFFFFFII..
    ....IIIII....
  `),
  noodles: sprite(`
    ...........F...F
    ..........F...F.
    ..NNnNNNnNFNNFN.
    .NnNNNnNNFnNFNNN
    wwwwwwwwwwwwwwww
    orrrrrrrrrrrrrrR
    orrrrrrrrrrrrrrR
    .orrrrrrrrrrrrR.
    .orrrrrrrrrrrRR.
    ..orrrrrrrrrRR..
    ...rrrrrrrrRR...
    ....RRRRRRRR....
  `),
  pickle: sprite(`
    ......Nff.
    .....Nffff
    ....Nffcff
    ....fffffc
    ...Nfffffc
    ...ffcfffc
    ..Nffffffc
    ..fffffcc.
    .Nfcffffc.
    .ffffffc..
    Nffffcfc..
    fffffcc...
    fcfffc....
    .cccc.....
  `),
  mug: sprite(`
    .oooooooooo.....
    orRRRRRRRRro....
    orrRRRRRRrrr....
    orrrrrrrrrrrrrr.
    owrrrrrrrrRr..rr
    owrrrrrrrrRr...r
    owrrrrrrrrRr...r
    orrrrrrrrrRr..rR
    orrrrrrrrrRrrrR.
    orrrrrrrrrRrRR..
    orrrrrrrrrRr....
    .rrrrrrrrRR.....
    ..RRRRRRRR......
  `),
  phone: sprite(`
    .KKKKKKKK.
    KkkkkkkkkK
    KkBBBBBBkd
    KkBwwwBBkd
    KkBBBBBBkd
    KkBbbbbBkd
    KkBBBBBBkd
    KkBpBbbBkd
    KkBBBBBBkd
    KkBbbbBBkd
    KkBBBBBBkd
    KkBbbbbBkd
    KkBBBBBBkd
    KkkkggkkKd
    Kkkkkkkkkd
    .dddddddd.
  `),
  laptop: sprite(`
    ..KKKKKKKKKKKKKKKK..
    ..KuuuuuuuuuuuuuuK..
    ..KumuuuuuuuuuuuuK..
    ..KuuummmmuuuuuuuK..
    ..KuuuBBBBBBuuuuuK..
    ..KuuummmuuuuuuuuK..
    ..KumuuuuuuuuuuuuK..
    ..KuuuuuuuuuuuuuuK..
    ..KkkkkkkkkkkkkkkK..
    .gggggggggggggggggg.
    gGgGgGgGgGgGgGgGgGgG
    gggggGGGGGGGGGgggggG
    kkkkkkkkkkkkkkkkkkkk
  `),
  laptopRed: sprite(`
    ..KKKKKKKKKKKKKKKK..
    ..KrrrrrrrrrrrrrrK..
    ..KrrrrrrwwrrrrrrK..
    ..KrrrrrrwwrrrrrrK..
    ..KrrrrrrwwrrrrrrK..
    ..KrrrrrrwwrrrrrrK..
    ..KrrrrrrrrrrrrrrK..
    ..KrrrrrrwwrrrrrrK..
    ..KkkkkkkkkkkkkkkK..
    .gggggggggggggggggg.
    gGgGgGgGgGgGgGgGgGgG
    gggggGGGGGGGGGgggggG
    kkkkkkkkkkkkkkkkkkkk
  `),
  rock: sprite(`
    ....fffff.....
    ..ffMfffccK...
    .gKKfccKKKKKk.
    .gKKKKKKkKKKkk
    gKKKKKKKkKKKKk
    gKKKKKKkkKKKKk
    gKKKkKKKKKKKkk
    gKKkkKKKKKKKkk
    .KKKKKKKKKKkk.
    .kKKKKKKKkkk..
    ..kkkkkkkk....
  `),
  bowl: sprite(`
    ...oooooooooooo...
    .wwooNNoooooooogg.
    wwwwwwwwwwwwwwwwgg
    wwwwwwwwwwwwwwwggg
    .wwwwwwwwwwwwwggg.
    .wwwwwwwwwwwwwggG.
    ..wwwwwwwwwwwggG..
    ...wwwwwwwwwggG...
    ....gwwwwwgggG....
    .....GGGGGGGG.....
    ....GGGGGGGGGG....
  `),
  suitcase: sprite(`
    ......GGGGGG......
    .....GG....GG.....
    .....G......G.....
    .VVVVVVVVVVVVVVVV.
    VvvvvvvvvvvvvvvvvU
    VvvvvvvvvvvvvvvvvU
    VvvvnnvvvvvvnnvvvU
    VvvvnnvvvvvvnnvvvU
    VUUUUUUUUUUUUUUUUU
    VvvvvvvvvvvvvvvvvU
    VvvvvvvvvvvvvvvvvU
    VvvvvvvvvvvvvvvvvU
    VvvvvvvvvvvvvvvvUU
    .UUUUUUUUUUUUUUUU.
    ..KK..........KK..
    ..KK..........KK..
  `),
  bubble: sprite(`
    ....wwwww..wwww.....
    ..wwwwwwwwwwwwwww...
    .wwwwwwwwwwwwwwwww..
    wwwwwwwwwwwwwwwwwww.
    wwwwwwwwwwwwwwwwwwww
    wwwwwwwwwwwwwwwwwwww
    wwwwwwwwwwwwwwwwwwww
    wwwwwwwwwwwwwwwwwwwg
    .wwwwwwwwwwwwwwwwwgg
    .wwwwwwwwwwwwwwwwgg.
    ..gwwwwwwwwwwwwggg..
    ...gggwwwwgggggg....
    .....ggggg..........
    ..ww................
    .wwwg...............
    ..gg................
    w...................
  `),
  bolt: sprite(`
    .....NNNNN
    ....Nnnnno
    ....Nnnno.
    ...Nnnnno.
    ...Nnnno..
    ..Nnnnno..
    ..Nnnnnnno
    .NNNNnnnno
    .....nnno.
    ....Nnnno.
    ....Nnno..
    ...Nnnno..
    ...Nnno...
    ..Nnno....
    ..Nno.....
    ..no......
  `),
  tumbleweed: sprite(`
    .....F...I.....
    ...FFIFFFFIF..F
    ..FI.F..I.FFIF.
    .FF.IFFF.F..IF.
    .F.F..I.FFI..FF
    FFI.FF.I..FF.IF
    F..I.FFFFI.F..F
    FF.FI..F.FF.IFF
    F.FF.FI.F.IF..F
    FI..FF.FFI.FF.F
    .FF.I.FF..F.IF.
    .FIFF..IFF.FF..
    F.FF.FFF.IFF...
    ...FFIF.FFF....
    ......F...F....
  `),
  bell: sprite(`
    ......NN......
    .....N..o.....
    ......nn......
    ....NNnnno....
    ...Nnnnnnno...
    ..NnNnnnnnno..
    ..NnNnnnnnno..
    ..NnNnnnnnno..
    ..NnNnnnnnno..
    .NnnNnnnnnnno.
    .Nnnnnnnnnnno.
    Nnnnnnnnnnnnno
    Noooooooooooor
    .....oro......
    ......r.......
  `),
  speech: sprite(`
    ..wwwwwwwwwwwwwwww..
    .wwwwwwwwwwwwwwwwww.
    wwwwwwwwwwwwwwwwwwww
    wwwwwwwwwwwwwwwwwwww
    wwwweewwwweewwwweeww
    wwwweewwwweewwwweeww
    wwwwwwwwwwwwwwwwwwww
    wwwwwwwwwwwwwwwwwwwg
    .wwwwwwwwwwwwwwwwgg.
    ..gwwwwggggggggggg..
    ...www..............
    ..www...............
    .gw.................
  `),
  heart: sprite(`
    .PP...pp.
    PppP.pppp
    PpppppppR
    Ppppppppr
    .pppppppR
    ..pppppR.
    ...pppR..
    ....pR...
  `),
  heartSmall: sprite(`
    .p.p.
    PpppR
    PpppR
    .ppR.
    ..R..
  `),
  star: sprite(`
    ....N....
    ....n....
    ...NnN...
    NNNnnnnno
    .Nnnnnno.
    ..nnnnn..
    ..nnnno..
    .Nnn.nno.
    .no...oo.
  `),
  shirt: sprite(`
    ...MMMm....mmMM...
    .MMmmmmmccmmmmmmM.
    Mmmmmmmmmmmmmmmmmc
    Mmmmmmmmmmmmmmmmmc
    Mmmmmmmmmmmmmmmmmc
    .mmcMmmmmmmmmcmmc.
    ..c.Mmmmmmmmmc.c..
    ....Mmmmmmmmmc....
    ....Mmmmmmmmmc....
    ....Mmmmmmmmmc....
    ....Mmmmmmmmmc....
    ....Mmmmmmmmcc....
    ....Mmmmmmmccc....
    .....cccccccc.....
  `),
  // The gifts the pet finds, besides the rock.
  sock: sprite(`
    ...wwwwwww....
    ...wwwwwwg....
    ...rrrrrrR....
    ...wwwwwwg....
    ...Bbbbbbu....
    ...Bbbbbbu....
    ...Bbbbbbu....
    ...Bbbbbbu....
    ...Bbbbbbbu...
    ..rBbbbbbbbbr.
    .rrbbbbbbbbrrr
    .rRbbbbbbbbrrR
    ..RubbbbbburRR
    ...uuuuuuuRR..
  `),
  key: sprite(`
    ...Nno...
    ...Nnonn.
    ...Nnooo.
    ...Nno...
    ...Nnonn.
    ...Nnooo.
    ...Nno...
    ...Nno...
    ..NNnnn..
    .Nnnnnno.
    Nnn...nno
    Nn.....no
    Nn.....no
    Nnn...nno
    .nnnnnoo.
    ..ooooo..
  `),
  leaf: sprite(`
    ......n......
    .....noo.....
    ....nooRo....
    ...noooRoor..
    ....nooRor...
    ..nooooRooor.
    ...noooRoor..
    .nooRooRoRoor
    ...nooRRRor..
    ..noooRRooor.
    ....nooRor...
    .....oRr.....
    ......R......
    ......J......
    ......J......
  `),
};

/**
 * Where the hand goes on a prop the pet holds: the pixel of the sprite,
 * from its top left corner, that lands on the hand anchor.
 */
export const GRIP: Partial<Record<PropId, readonly [number, number]>> = {
  mug: [3, 11],
  phone: [1, 13],
  laptop: [3, 12],
  laptopRed: [3, 12],
  rock: [4, 10],
  sock: [3, 13],
  key: [4, 15],
  leaf: [6, 14],
  bowl: [5, 10],
};

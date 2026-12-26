"""keyframe.py SHOT_ID K [K ...] : draw frames K of a shot (counted from the
shot's first frame) with a ruled grid in source pixels, into work/key-SHOT-N.png,
so the device's four front corners can be read off by eye for outline.py.
With --check, draw the corners from outline/SHOT.tsv over the frames instead."""
import os
import sys

import cv2
import numpy as np

from reel import HERE, WORK, frames, shots

# The part of the frame to draw (x, y, w, h, zoom) where the device is small; any other shot gets the whole frame.
VIEW = {"23": (120, 330, 560, 600, 1.25), "29": (0, 250, 720, 900, 1.0), "08": (0, 250, 720, 700, 1.0), "15": (0, 300, 720, 800, 1.0)}
PER_SHEET = 4


def ruled(img, x0, y0, w, h, zoom):
    out = cv2.resize(img[y0 : y0 + h, x0 : x0 + w], None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC)
    for x in range((x0 // 50 + 1) * 50, x0 + w, 50):
        px = int((x - x0) * zoom)
        cv2.line(out, (px, 0), (px, out.shape[0]), (255, 255, 255) if x % 100 == 0 else (150, 150, 150), 1)
        if x % 100 == 0:
            cv2.putText(out, str(x), (px + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
    for y in range((y0 // 50 + 1) * 50, y0 + h, 50):
        py = int((y - y0) * zoom)
        cv2.line(out, (0, py), (out.shape[1], py), (255, 255, 255) if y % 100 == 0 else (150, 150, 150), 1)
        if y % 100 == 0:
            cv2.putText(out, str(y), (2, py - 2), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
    return out


def main(args):
    check = "--check" in args
    args = [a for a in args if a != "--check"]
    shot = next(s for s in shots() if s["id"] == args[0])
    imgs = [img for _, img in frames(shot["f0"], shot["f1"])]
    view = VIEW.get(args[0]) or (0, 0, imgs[0].shape[1], imgs[0].shape[0], 1.0)
    marks = {}
    if check:
        for line in open(os.path.join(HERE, "outline", f"{args[0]}.tsv")).read().split("\n")[1:]:
            if line.strip():
                v = [float(x) for x in line.split("\t")]
                marks[int(v[0])] = np.array(v[1:]).reshape(4, 2)
    ks = [int(a) for a in args[1:]] or sorted(marks)
    tiles = []
    for k in ks:
        img = imgs[k].copy()
        if k in marks:
            cv2.polylines(img, [marks[k].astype(np.int32)], True, (255, 0, 255), 1, cv2.LINE_AA)
        tile = ruled(img, *view)
        cv2.putText(tile, f"k={k}", (30, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 2)
        tiles.append(tile)
    for n in range(0, len(tiles), PER_SHEET):
        cv2.imwrite(os.path.join(WORK, "work", f"key-{args[0]}-{n // PER_SHEET}.png"), np.hstack(tiles[n : n + PER_SHEET]))
    print(len(imgs), "frames;", len(tiles), "drawn")


main(sys.argv[1:])

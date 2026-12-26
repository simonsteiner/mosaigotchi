"""qa.py : work/qa-rect.png and work/qa-cells.png, four moments of every
tracked shot (first frame, a third in, two thirds in, last), to check by eye
that the device sits square and still in its window."""
import glob
import os

import cv2
import numpy as np

from reel import WORK

for kind in ("rect", "cells"):
    tiles = []
    for path in sorted(glob.glob(os.path.join(WORK, "rectified", f"*-{kind}.mp4"))):
        cap = cv2.VideoCapture(path)
        imgs = [img for ok, img in iter(cap.read, (False, None))]
        for q, k in enumerate((0, len(imgs) // 3, 2 * len(imgs) // 3, len(imgs) - 1)):
            tile = cv2.resize(imgs[k], (200, 200), interpolation=cv2.INTER_AREA)
            if q == 0:
                cv2.putText(tile, os.path.basename(path)[:2], (4, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 2)
            tiles.append(tile)
    while len(tiles) % 12:
        tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite(os.path.join(WORK, "work", f"qa-{kind}.png"), np.vstack([np.hstack(tiles[i : i + 12]) for i in range(0, len(tiles), 12)]))

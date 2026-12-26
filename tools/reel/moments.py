"""moments.py SHOT[,SHOT...] [EVERY] : rectified shots as a sheet, one tile every EVERY frames.

Each tile carries its shot, frame number and seconds into the shot. Goes to
work/moments-SHOT.png (the shots joined with a dash).
"""
import os
import sys

import cv2
import numpy as np

from reel import FPS, WORK

ids, every = sys.argv[1].split(","), int(sys.argv[2]) if len(sys.argv) > 2 else 3
tiles = []
for shot in ids:
    cap = cv2.VideoCapture(os.path.join(WORK, "rectified", f"{shot}-rect.mp4"))
    k = 0
    while True:
        ok, img = cap.read()
        if not ok:
            break
        if k % every == 0:
            t = cv2.resize(img, (240, 240), interpolation=cv2.INTER_AREA)
            cv2.rectangle(t, (0, 0), (132, 18), (0, 0, 0), -1)
            cv2.putText(t, f"{shot}: {k} {k / FPS:.2f}s", (3, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
            tiles.append(t)
        k += 1
cols = 8
while len(tiles) % cols:
    tiles.append(np.zeros_like(tiles[0]))
rows = [np.hstack(tiles[i : i + cols]) for i in range(0, len(tiles), cols)]
cv2.imwrite(os.path.join(WORK, "work", f"moments-{'-'.join(ids)}.png"), np.vstack(rows))
print(ids, len(rows), "rows")

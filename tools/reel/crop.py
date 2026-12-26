"""Find one fixed crop box per device shot: the dark case against the table.

Writes crops.tsv (id, x, y, w, h) and work/crops.png to check the boxes by eye.
A caption that touches the device only makes the box taller, which is harmless.
"""
import os

import cv2
import numpy as np

from reel import HERE, WORK, frames, shots

W, H = 720, 1280
PAD = 0.07
# Held in the hand, the case merges with the black jumper: these are set by eye.
BY_EYE = {"08": (0, 250, 720, 700), "15": (40, 340, 680, 740), "23": (160, 380, 480, 520), "29": (0, 300, 720, 820)}


def device_box(img):
    v = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)[:, :, 2]
    dark = (v < 70).astype(np.uint8)
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(dark)
    if n < 2:
        return None
    k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, w, h, area = stats[k]
    return (x, y, x + w, y + h) if area > 20000 else None


rows, tiles = [], []
for s in shots():
    if s["kind"] not in ("table", "hand"):
        continue
    boxes, mid = [], None
    for n, img in frames(s["f0"], s["f1"], 3):
        b = device_box(img)
        if b:
            boxes.append(b)
        if mid is None and n >= (s["f0"] + s["f1"]) // 2:
            mid = img
    if not boxes:
        print(s["id"], "no box")
        continue
    b = np.array(boxes)
    x0, y0 = np.percentile(b[:, 0], 5), np.percentile(b[:, 1], 5)
    x1, y1 = np.percentile(b[:, 2], 95), np.percentile(b[:, 3], 95)
    px, py = (x1 - x0) * PAD, (y1 - y0) * PAD
    x0, y0 = max(0, int(x0 - px)), max(0, int(y0 - py))
    x1, y1 = min(W, int(x1 + px)), min(H, int(y1 + py))
    w, h = (x1 - x0) // 2 * 2, (y1 - y0) // 2 * 2
    x0, y0, w, h = BY_EYE.get(s["id"], (x0, y0, w, h))
    rows.append((s["id"], x0, y0, w, h))
    cv2.rectangle(mid, (x0, y0), (x0 + w, y0 + h), (0, 255, 255), 6)
    cv2.putText(mid, s["id"], (20, 1240), cv2.FONT_HERSHEY_SIMPLEX, 4, (0, 255, 255), 8)
    tiles.append(cv2.resize(mid, (180, 320)))

with open(os.path.join(HERE, "crops.tsv"), "w") as f:
    f.write("id\tx\ty\tw\th\n")
    for r in rows:
        f.write("\t".join(str(v) for v in r) + "\n")
        print(*r)
while len(tiles) % 9:
    tiles.append(np.zeros_like(tiles[0]))
sheet = np.vstack([np.hstack(tiles[i : i + 9]) for i in range(0, len(tiles), 9)])
cv2.imwrite(os.path.join(WORK, "work", "crops.png"), sheet)

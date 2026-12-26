"""cadence.py : does the camera repeat frames, and how often does each screen step?

Part 1: the mean difference between neighbouring frames of the whole reel, at
quarter size, over the whole frame. A repeated frame shows as a difference near
zero; a pattern of repeats would mean the footage was shot at another rate.
Part 2: per rectified shot, the gaps (in frames) between frames that change.
"""
import csv
import glob
import os
from collections import Counter

import cv2
import numpy as np

from reel import VIDEO, WORK, shots

cap = cv2.VideoCapture(VIDEO)
prev, diffs = None, []
while True:
    ok, img = cap.read()
    if not ok:
        break
    g = cv2.cvtColor(cv2.resize(img, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32)
    diffs.append(0.0 if prev is None else float(np.abs(g - prev).mean()))
    prev = g
diffs = np.array(diffs)
np.save(os.path.join(WORK, "work", "framediff.npy"), diffs)
print("frames", len(diffs), "median diff", round(float(np.median(diffs)), 2))
for s in shots():
    d = diffs[s["f0"] + 1 : s["f1"]]
    low = d < max(0.25, 0.25 * np.median(d))
    print(s["id"], s["kind"], "n", len(d), "median", round(float(np.median(d)), 2), "min", round(float(d.min()), 2), "repeats", int(low.sum()), "at", (np.nonzero(low)[0][:12] + 1).tolist())

print()
for p in sorted(glob.glob(os.path.join(WORK, "rectified", "??-beats.tsv"))):
    rows = list(csv.DictReader(open(p), delimiter="\t"))
    v = np.array([int(r["cells_on"]) + int(r["cells_off"]) for r in rows])
    busy = np.nonzero(v >= 8)[0]
    still = np.nonzero(v < 8)[0]
    gaps = Counter(np.diff(busy).tolist())
    sgaps = Counter(np.diff(still).tolist())
    print(os.path.basename(p)[:2], "busy", len(busy), "of", len(v), "gaps between busy", dict(sorted(gaps.items())), "| between still", dict(sorted(sgaps.items())))

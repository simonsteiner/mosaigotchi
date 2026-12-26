"""probe.py TIME : fit the lattice in one frame and draw it, to judge the fit by eye."""
import os
import sys

import cv2
import numpy as np

from lattice import basis, corners, fit
from reel import FPS, WORK, frames

t = float(sys.argv[1])
n = round(t * FPS)
_, img = next(frames(n, n + 1))
r = fit(img)
u, v = basis(img, np.median(corners(img), axis=0))
print("basis", u.round(2), v.round(2), "pitch", np.hypot(*u).round(2), np.hypot(*v).round(2))
print({k: (v if k in ("all", "rms") else len(v)) for k, v in r.items() if k != "H"})
print("index range", r["idx"].min(axis=0), r["idx"].max(axis=0))
out = img.copy()
lo, hi = r["idx"].min(axis=0) - 4, r["idx"].max(axis=0) + 4
for a in range(lo[0], hi[0] + 1):
    ends = cv2.perspectiveTransform(np.float32([[[a, lo[1]], [a, hi[1]]]]), r["H"])[0]
    cv2.line(out, tuple(map(int, ends[0])), tuple(map(int, ends[1])), (255, 255, 255), 1, cv2.LINE_AA)
for b in range(lo[1], hi[1] + 1):
    ends = cv2.perspectiveTransform(np.float32([[[lo[0], b], [hi[0], b]]]), r["H"])[0]
    cv2.line(out, tuple(map(int, ends[0])), tuple(map(int, ends[1])), (255, 255, 255), 1, cv2.LINE_AA)
for p in r["pts"]:
    cv2.circle(out, (int(round(p[0])), int(round(p[1]))), 2, (255, 0, 255), -1)
cv2.imwrite(os.path.join(WORK, "work", "probe.png"), out)
cx, cy = np.median(r["pts"], axis=0).astype(int)
x0, y0 = max(0, min(cx - 150, 420)), max(0, min(cy - 150, 980))
z = out[y0 : y0 + 300, x0 : x0 + 300]
cv2.imwrite(os.path.join(WORK, "work", "probe-zoom.png"), cv2.resize(z, None, fx=4, fy=4, interpolation=cv2.INTER_NEAREST))

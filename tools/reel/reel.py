"""Shared helpers: where things are, the shot list and frame access for the reel."""
import csv
import os

import cv2
import numpy as np

# HERE holds what is ours: the scripts, the shot list, the corners marked by eye.
# WORK holds the reel and everything made from it, and is never committed.
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.abspath(os.environ.get("REEL_WORK") or os.path.join(HERE, "..", "..", "experiments", "reel"))
VIDEO = os.environ.get("REEL_VIDEO") or os.path.join(WORK, "source", "reel.mp4")
FPS = 30
for _d in ("clips", "rectified", "work"):
    os.makedirs(os.path.join(WORK, _d), exist_ok=True)


def shots():
    with open(os.path.join(HERE, "shots.tsv"), newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    for r in rows:
        r["start"], r["end"] = float(r["start"]), float(r["end"])
        r["f0"] = round(r["start"] * FPS)
        r["f1"] = round(r["end"] * FPS)  # exclusive
    return rows


def frames(f0, f1, step=1):
    """Yield (index, BGR frame) for f0 <= index < f1."""
    cap = cv2.VideoCapture(VIDEO)
    cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
    for n in range(f0, f1):
        ok, img = cap.read()
        if not ok:
            break
        if (n - f0) % step == 0:
            yield n, img
    cap.release()


def caption_band(img):
    """Rows the burned-in caption covers: white pixel lettering near the top."""
    hsv = cv2.cvtColor(img[:440], cv2.COLOR_BGR2HSV)
    white = (hsv[:, :, 2] > 225) & (hsv[:, :, 1] < 40)
    rows = np.nonzero(white.sum(axis=1) >= 8)[0]
    return (max(0, rows[0] - 14), rows[-1] + 14) if len(rows) else None

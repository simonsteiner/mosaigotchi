"""beats.py SHOT_ID : read the timing off a rendered shot.

Writes rectified/SHOT-beats.tsv, one row per frame (frame in the shot, seconds
in the shot, seconds in the reel, cells switched on, cells switched off), and
rectified/SHOT-bursts.tsv, one row per burst of change, and
rectified/SHOT-beats.png, the screen as each burst settles. A burst
is a run of changing frames; between bursts the screen holds still.

The camera blends two screen frames into one whenever the screen redraws
during an exposure, so a single redraw often shows as two changing frames.
Flicker of one frame is voted out, and a cell the caption or the frame's edge
hides in either frame is not counted.
"""
import os
import sys

import cv2
import numpy as np

from reel import FPS, WORK, shots
from render import PAD

MIN_CELLS = 8  # fewer switched cells than this is noise, not a change
GAP = 1  # still frames a burst may contain


def main(shot_id):
    shot = next(s for s in shots() if s["id"] == shot_id)
    out = os.path.join(WORK, "rectified", shot_id)
    lit = np.load(f"{out}-cells.npy")[:, PAD:-PAD, PAD:-PAD]
    known, on = lit >= 0, lit == 1
    vote = on.copy()
    for k in range(1, len(on) - 1):
        vote[k] = (on[k - 1].astype(int) + on[k] + on[k + 1]) >= 2
    went = np.zeros((len(vote), 2), int)
    for k in range(1, len(vote)):
        both = known[k] & known[k - 1]
        went[k] = (vote[k] & ~vote[k - 1] & both).sum(), (~vote[k] & vote[k - 1] & both).sum()
    with open(f"{out}-beats.tsv", "w") as f:
        f.write("frame\tin_shot_s\tin_reel_s\tcells_on\tcells_off\n")
        for k, (a, b) in enumerate(went):
            f.write(f"{k}\t{k / FPS:.3f}\t{shot['start'] + k / FPS:.3f}\t{a}\t{b}\n")
    busy = np.nonzero(went.sum(axis=1) >= MIN_CELLS)[0]
    bursts = []
    for k in busy:
        if bursts and k - bursts[-1][1] <= GAP + 1:
            bursts[-1][1] = k
        else:
            bursts.append([k, k])
    cap = cv2.VideoCapture(f"{out}-cells.mp4")
    frames = [img for ok, img in iter(cap.read, (False, None))]
    tiles = []
    print(f"shot {shot_id}: {len(bursts)} bursts in {len(vote)} frames ({len(vote) / FPS:.2f} s)")
    log = open(f"{out}-bursts.tsv", "w")
    log.write("shot\tfrom_s\tto_s\tfrom_reel_s\tframes\tcells\tstill_frames_after\n")
    for b, (k0, k1) in enumerate(bursts):
        until = bursts[b + 1][0] if b + 1 < len(bursts) else len(vote)
        hold = until - k1 - 1
        cells = went[k0 : k1 + 1].sum()
        log.write(f"{shot_id}\t{k0 / FPS:.3f}\t{k1 / FPS:.3f}\t{shot['start'] + k0 / FPS:.3f}\t{k1 - k0 + 1}\t{cells}\t{hold}\n")
        print(f"  {k0 / FPS:5.2f}s to {k1 / FPS:5.2f}s  {k1 - k0 + 1:2d} frames, {cells:4d} cells switched, then still for {hold} frames ({hold / FPS:.2f} s)")
        tile = cv2.resize(frames[min(k1 + 1, len(frames) - 1)], (300, 300), interpolation=cv2.INTER_AREA)
        cv2.putText(tile, f"{k0 / FPS:.2f}-{k1 / FPS:.2f}s  still {hold}f", (4, 292), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 255), 1, cv2.LINE_AA)
        tiles.append(tile)
    log.close()
    if not tiles:
        return
    while len(tiles) % 6:
        tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite(f"{out}-beats.png", np.vstack([np.hstack(tiles[i : i + 6]) for i in range(0, len(tiles), 6)]))


if __name__ == "__main__":
    main(sys.argv[1])

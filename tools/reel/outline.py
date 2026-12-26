"""outline.py SHOT_ID : track a hand-held shot from corners marked by eye.

outline/SHOT.tsv holds the four corners of the device's front (top-left,
top-right, bottom-right, bottom-left, in source pixels) on a few keyframes,
counted from the shot's first frame; keyframe.py draws the frames to read them
off and, with --check, draws them back. Between two keyframes the device is
followed by optical flow, forwards from the one and backwards from the other,
and the two are blended, so that neither drifts.

Where a cell is at least MIN_PITCH pixels wide the pixel lattice then sharpens
each frame: the corners marked by eye are good to a cell at best, the lattice
to a fraction of one. Smaller than that the cells cannot be told apart, and the
outline is all there is.

Writes rectified/SHOT.npz like track.py; carried marks the frames the lattice
did not sharpen.
"""
import os
import sys

import cv2
import numpy as np

from front import SIDE
from lattice import corners, fit, snap
from reel import HERE, WORK, frames, shots
from track import laid_on, lit_cells, shifted

FRONT = np.float32([[0, 0], [SIDE, 0], [SIDE, SIDE], [0, SIDE]])
MIN_PITCH = 6.0


def at_front(H):
    return cv2.perspectiveTransform(FRONT[None], H)[0]


def follow(a, b, H):
    """Homography that moves frame a's device onto frame b, or None."""
    mask = np.zeros(a.shape[:2], np.uint8)
    cv2.fillConvexPoly(mask, at_front(H).astype(np.int32), 255)
    ga, gb = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)
    pts = cv2.goodFeaturesToTrack(ga, 600, 0.01, 5, mask=mask)
    if pts is None or len(pts) < 16:
        return None
    nxt, ok, _ = cv2.calcOpticalFlowPyrLK(ga, gb, pts, None, winSize=(25, 25), maxLevel=4)
    ok = ok.ravel() == 1
    if ok.sum() < 16:
        return None
    G, inl = cv2.findHomography(pts[ok], nxt[ok], cv2.RANSAC, 2.5)
    return G if G is not None and inl.sum() >= 12 else None


def between(imgs, a, Ha, b, Hb):
    """The lattice for the frames from keyframe a to keyframe b."""
    fwd, back = {a: Ha}, {b: Hb}
    for k in range(a, b):
        G = follow(imgs[k], imgs[k + 1], fwd[k])
        fwd[k + 1] = G @ fwd[k] if G is not None else fwd[k]
    for k in range(b, a, -1):
        G = follow(imgs[k], imgs[k - 1], back[k])
        back[k - 1] = G @ back[k] if G is not None else back[k]
    out = {}
    for k in range(a, b + 1):
        t = (k - a) / (b - a)
        mix = (1 - t) * at_front(fwd[k]) + t * at_front(back[k])
        out[k] = cv2.getPerspectiveTransform(FRONT, mix.astype(np.float32))
    return out


def sharpened(img, H):
    """The lattice fitted to this frame's corners, starting within half a cell
    of H, or None. The start is slid in eighths of a cell to where most corners
    fall on vertices."""
    pts = corners(img)
    if len(pts) < 40:
        return None
    best, at = 0, None
    for dx in np.arange(-0.5, 0.5, 0.125):
        for dy in np.arange(-0.5, 0.5, 0.125):
            n = len(snap(pts, shifted(H, dx, dy))[0])
            if n > best:
                best, at = n, (dx, dy)
    r = fit(img, shifted(H, *at)) if at else None
    if r is None or r["rms"] > 1.5 or len(r["idx"]) < 60:
        return None
    pitch = np.hypot(*(at_front(H)[1] - at_front(H)[0])) / SIDE
    if np.abs(at_front(r["H"]) - at_front(H)).max() > 1.5 * pitch:
        return None
    return r


def main(shot_id):
    shot = next(s for s in shots() if s["id"] == shot_id)
    imgs = [img for _, img in frames(shot["f0"], shot["f1"])]
    n = len(imgs)
    keys = {}
    for line in open(os.path.join(HERE, "outline", f"{shot_id}.tsv")).read().split("\n")[1:]:
        if line.strip():
            v = [float(x) for x in line.split("\t")]
            keys[int(v[0])] = cv2.getPerspectiveTransform(FRONT, np.float32(v[1:]).reshape(4, 2))
    ks = sorted(keys)
    assert ks[0] == 0 and ks[-1] == n - 1, "the first and the last frame must be keyframes"
    Hs = {}
    for a, b in zip(ks, ks[1:]):
        Hs.update(between(imgs, a, keys[a], b, keys[b]))
    Hs = [Hs[k] for k in range(n)]
    pitch = np.median([np.hypot(*(at_front(H)[1] - at_front(H)[0])) / SIDE for H in Hs])
    support, rms, carried = np.zeros(n, int), np.zeros(n), np.ones(n, bool)
    outlined = list(Hs)
    if pitch >= MIN_PITCH:
        for k in range(n):
            r = sharpened(imgs[k], Hs[k])
            if r is not None:
                Hs[k], support[k], rms[k], carried[k] = r["H"], len(r["idx"]), r["rms"], False
        if (~carried).mean() < 0.5:  # too soft a picture: a few sharpened frames among
            Hs, carried = outlined, np.ones(n, bool)  # the rest would only make it jump
        ref = None  # sharpened frames may still differ by a whole cell: lay each on the last
        for k in range(n):
            if carried[k]:
                continue
            cells = lit_cells(imgs[k], Hs[k])
            if ref is not None:
                (di, dj), match = laid_on(ref, cells, reach=1)
                if (di or dj) and match >= 0.5:
                    Hs[k] = shifted(Hs[k], -di, -dj)
                    cells = lit_cells(imgs[k], Hs[k])
            ref = cells
    np.savez(os.path.join(WORK, "rectified", f"{shot_id}.npz"), n=[shot["f0"] + k for k in range(n)], H=Hs,
             support=support, rms=rms, carried=carried, window=(0, 0, SIDE))
    fitted = ~carried
    print(f"shot {shot_id}: {n} frames, {len(ks)} keyframes, cell {pitch:.1f} px wide, sharpened by the lattice {fitted.sum()}"
          + (f" (support {int(np.median(support[fitted]))}, rms {np.median(rms[fitted]):.2f})" if fitted.any() else ""))


if __name__ == "__main__":
    main(sys.argv[1])

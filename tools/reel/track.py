"""track.py SHOT_ID : fit the lattice in every frame of a shot, in one index
frame for the whole shot: cell (0, 0) is the top-left cell of the device's front.

1. The shot's best frame is fitted from scratch; its scale is checked by
   refitting it finer and coarser, since a fit can count two cells as one or
   half cells as whole ones.
2. From there the tracker walks out both ways. Each frame is fitted on its own
   and laid on the frame before by whole cells so that the lit cells match. A
   frame with no usable fit (a blank screen, a finger) is carried: the motion of
   the case and the table around the lit cells moves the last lattice along.
3. Matching lit cells can slip by whole cells where the picture is periodic or
   swaps completely. The front's position, which does not depend on the picture,
   finds those slips and sets each stretch right.
4. A short carried run between two fitted frames is replaced by a blend of the two.

Writes rectified/SHOT.npz: frame numbers, a homography per frame (cell index ->
image), support and error of each fit, which frames were carried, the window.
"""
import os
import sys

import cv2
import numpy as np

from front import SIDE, SPAN, front_at
from lattice import fit, lit_mask
from reel import WORK, caption_band, frames, shots

REACH = 20  # the fit is judged at four points this many cells from its middle


def shifted(H, di, dj):
    """The same lattice with cell (di, dj) renamed (0, 0)."""
    return H @ np.array([[1, 0, di], [0, 1, dj], [0, 0, 1.0]])


def lit_cells(img, H):
    """Which cells are lit, sampled at the cell centres."""
    soft = cv2.GaussianBlur(lit_mask(img) * 255, (0, 0), 2)
    to_map = np.array([[1, 0, SPAN - 0.5], [0, 1, SPAN - 0.5], [0, 0, 1.0]]) @ np.linalg.inv(H)
    return cv2.warpPerspective(soft, to_map, (2 * SPAN, 2 * SPAN)) > 127


def laid_on(ref, cells, reach=2):
    """The whole-cell shift that lays this frame's lit cells on the reference,
    and the share of the smaller set that then matches. A shift has to earn
    its distance: a periodic picture matches at many."""
    best, at, hit = -1e9, (0, 0), 0
    for di in range(-reach, reach + 1):
        for dj in range(-reach, reach + 1):
            both = (np.roll(cells, (dj, di), axis=(0, 1)) & ref).sum()
            score = both - 0.03 * ref.sum() * (abs(di) + abs(dj))
            if score > best:
                best, at, hit = score, (di, dj), both
    return at, hit / max(1, min(cells.sum(), ref.sum()))


def flow(prev, img, H_prev, mid):
    """Homography that moves prev's picture onto img, from the case and the
    table around it, or None. The lit cells are left out because they animate,
    the caption band because it stands still in the picture."""
    quad = cv2.perspectiveTransform(np.float32([[[-45, -45], [45, -45], [45, 45], [-45, 45]]]) + mid, H_prev)
    mask = np.zeros(prev.shape[:2], np.uint8)
    cv2.fillConvexPoly(mask, quad[0].astype(np.int32), 255)
    for im in (prev, img):
        mask[cv2.dilate(lit_mask(im), np.ones((15, 15), np.uint8)) > 0] = 0
        band = caption_band(im)
        if band:
            mask[band[0] : band[1]] = 0
    a, b = cv2.cvtColor(prev, cv2.COLOR_BGR2GRAY), cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    pts = cv2.goodFeaturesToTrack(a, 800, 0.01, 6, mask=mask)
    if pts is None or len(pts) < 20:
        return None
    nxt, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None, winSize=(21, 21), maxLevel=3)
    ok = ok.ravel() == 1
    if ok.sum() < 20:
        return None
    G, inl = cv2.findHomography(pts[ok], nxt[ok], cv2.RANSAC, 2.0)
    return G if G is not None and inl.sum() >= 20 else None


def probes(H, mid):
    at = np.float32([[[-REACH, -REACH], [REACH, -REACH], [REACH, REACH], [-REACH, REACH]]]) + mid
    return cv2.perspectiveTransform(at, H)[0]


def rescaled(H):
    """The lattices a fit may stand for: itself, one that counted two cells as
    one, and one that counted half cells (with either parity on each axis)."""
    yield H
    yield H @ np.diag([0.5, 0.5, 1.0])
    for a in (0, 1):
        for b in (0, 1):
            yield shifted(H, a, b) @ np.diag([2.0, 2.0, 1.0])


def aligned(H, H_ref, mid):
    """A fresh fit has its own origin and maybe its own scale. Pick the reading
    of it that is a whole-cell shift of the reference, and undo the shift."""
    best = None
    for Hc in rescaled(H):
        T = np.linalg.inv(Hc) @ H_ref  # reference index -> this index
        at = np.float32([[[-REACH, -REACH], [REACH, REACH]]]) + mid
        got = cv2.perspectiveTransform(at, T)[0]
        scale = np.hypot(*(got[1] - got[0])) / np.hypot(*(at[0, 1] - at[0, 0]))
        move = cv2.perspectiveTransform(np.float32([[mid]]), T)[0, 0] - mid
        miss = abs(scale - 1) + np.abs(move - np.round(move)).max()
        if best is None or miss < best[0]:
            best = (miss, shifted(Hc, *np.round(move)))
    return best[1]


def step(prev, img, H_prev, mid, usual):
    """The lattice in img, given it in prev: (H, support, rms, carried).
    usual is the support a fit has had lately in this shot."""
    ref = lit_cells(prev, H_prev)
    r = fit(img, H_prev)
    if r is None or r["rms"] > 1.5 or len(r["idx"]) < 0.6 * usual:
        fresh = fit(img)
        if fresh is not None and (r is None or len(fresh["idx"]) > len(r["idx"])):
            r = fresh
    G = flow(prev, img, H_prev, mid)
    H_pred = G @ H_prev if G is not None else H_prev
    if r is not None and r["rms"] < 1.6 and len(r["idx"]) >= 40:
        H = aligned(r["H"], H_prev, mid)
        (di, dj), match = laid_on(ref, lit_cells(img, H))
        H = shifted(H, -di, -dj)
        pitch = np.hypot(*(probes(H, mid)[1] - probes(H, mid)[0])) / (2 * REACH)
        off = min(np.abs(probes(H, mid) - probes(Hx, mid)).max() for Hx in (H_prev, H_pred))
        if match >= 0.5 or off < 0.45 * pitch:
            return H, len(r["idx"]), r["rms"], False
    return H_pred, 0, 0.0, True


def anchor(imgs):
    """The frame whose from-scratch fit is best, and that fit at the true scale."""
    best, at = None, None
    for k in range(0, len(imgs), 3):
        r = fit(imgs[k])
        if r is not None:
            score = len(r["idx"]) / max(r["rms"], 0.8) ** 2
            if best is None or score > best[0]:
                best, at = (score, r), k
    if best is None:
        return None, None, None, 0
    r = best[1]
    H, base = r["H"], len(r["idx"])
    # The corners themselves say which reading is true. If the fit counted two
    # cells as one, the finer lattice catches the corners in between and gains
    # support. If it counted half cells, nearly every corner sits on every
    # second vertex, so one coarser lattice keeps the support; a true lattice
    # read coarser loses most of it.
    readings = list(rescaled(r["H"]))
    finer = fit(imgs[at], readings[1])
    coarser = [c for c in (fit(imgs[at], Hc) for Hc in readings[2:]) if c is not None]
    coarser.sort(key=lambda c: -len(c["idx"]))
    if finer is not None and len(finer["idx"]) >= 1.5 * base:
        H = finer["H"]
    elif coarser and len(coarser[0]["idx"]) >= 0.85 * base:
        H = coarser[0]["H"]
    mid = np.round(cv2.perspectiveTransform(np.float32([[r["pts"].mean(axis=0)]]), np.linalg.inv(H))[0, 0])
    return at, H, mid, len(r["idx"])


def stretches(where):
    """Split the frames where the front's start jumps and stays: a slip of the
    walk. where is a list of (frame, i0, j0) from frames that pin the front down.
    Returns [(first frame, i0, j0)], one per stretch."""
    out, cur = [], [where[0]]
    for q, (k, i, j) in enumerate(where[1:], 1):
        ci, cj = np.median([c[1] for c in cur]), np.median([c[2] for c in cur])
        nxt = where[q : q + 3]
        away = [max(abs(a - ci), abs(b - cj)) >= 2.5 for _, a, b in nxt]
        same = max(max(abs(a - i), abs(b - j)) for _, a, b in nxt) <= 1.5
        if len(nxt) == 3 and all(away) and same:
            out.append((cur[0][0], ci, cj))
            cur = [(k, i, j)]
        else:
            cur.append((k, i, j))
    out.append((cur[0][0], np.median([c[1] for c in cur]), np.median([c[2] for c in cur])))
    return out


def blend(Ha, Hb, t, mid):
    """A lattice between two: the four probe points move in straight lines."""
    at = (np.float32([[-REACH, -REACH], [REACH, -REACH], [REACH, REACH], [-REACH, REACH]]) + mid).astype(np.float32)
    return cv2.getPerspectiveTransform(at, ((1 - t) * probes(Ha, mid) + t * probes(Hb, mid)).astype(np.float32))


def main(shot_id):
    shot = next(s for s in shots() if s["id"] == shot_id)
    imgs = [img for _, img in frames(shot["f0"], shot["f1"])]
    at, H0, mid, support0 = anchor(imgs)
    if at is None:
        print(f"shot {shot_id}: no frame could be fitted")
        return
    got = {at: (H0, support0, 0.0, False)}
    for way in (1, -1):
        k, usual = at, support0
        while 0 <= k + way < len(imgs):
            got[k + way] = step(imgs[k], imgs[k + way], got[k][0], mid, usual)
            k += way
            if not got[k][3]:
                usual = 0.7 * usual + 0.3 * got[k][1]
    n = len(imgs)
    Hs = [got[k][0] for k in range(n)]
    support = np.array([got[k][1] for k in range(n)])
    rms = np.array([got[k][2] for k in range(n)])
    carried = np.array([got[k][3] for k in range(n)])

    fronts = {k: front_at(imgs[k], Hs[k]) for k in range(n) if not carried[k]}
    sure = [(k, f[0], f[1]) for k, f in fronts.items() if f[2]]
    if len(sure) >= max(5, 0.3 * len(fronts)):
        parts = stretches(sure)
    else:  # the frame never shows enough of the front: take the middle of what fits
        parts = [(0, np.median([f[0] for f in fronts.values()]), np.median([f[1] for f in fronts.values()]))]
    starts = [p[0] for p in parts]
    starts[0] = 0
    for k in range(n):
        _, i0, j0 = parts[np.searchsorted(starts, k, side="right") - 1]
        Hs[k] = shifted(Hs[k], int(round(i0)), int(round(j0)))
    mid = mid - (int(round(parts[0][1])), int(round(parts[0][2])))

    blended = 0
    k = 0
    while k < n:
        if not carried[k]:
            k += 1
            continue
        end = k
        while end < n and carried[end]:
            end += 1
        if k > 0 and end < n and end - k <= 10:
            for q in range(k, end):
                Hs[q] = blend(Hs[k - 1], Hs[end], (q - k + 1) / (end - k + 1), mid)
            blended += end - k
        k = end

    os.makedirs(os.path.join(WORK, "rectified"), exist_ok=True)
    np.savez(os.path.join(WORK, "rectified", f"{shot_id}.npz"), n=[shot["f0"] + k for k in range(n)], H=Hs,
             support=support, rms=rms, carried=carried, window=(0, 0, SIDE))
    runs = "".join("c" if c else "." for c in carried).split(".")
    fitted = ~carried
    slips = " ".join(f"{k}:({i0:.0f},{j0:.0f})" for k, i0, j0 in parts)
    print(f"shot {shot_id}: {n} frames, anchor {at}, carried {carried.sum()} (longest {max(len(r) for r in runs)}, blended {blended})"
          f" | support {int(np.median(support[fitted]))}, rms {np.median(rms[fitted]):.2f}"
          f" | front sure in {len(sure)} of {len(fronts)}, score {np.median([f[3] for f in fronts.values()]):.2f} | stretches {slips}")


if __name__ == "__main__":
    main(sys.argv[1])

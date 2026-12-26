"""Where the device's front sits in a frame's lattice.

The front (glass and rim) is a square of SIDE cells in every shot: near black
where it is dark and saturated where it is lit, on a table of grey wood that is
neither, even in shadow. Sliding a SIDE-wide square over the frame, warped into
lattice space, and scoring "device inside, table just outside" gives the cell
the front starts at, without looking at what the screen shows.
"""
import cv2
import numpy as np

from reel import caption_band

SIDE = 69  # cells across the device's front
SPAN = 96  # the lattice-space canvas covers cell indices -SPAN .. SPAN
S = 2  # canvas pixels per cell
RING = 3  # cells of table looked at around the square


def front_at(img, H):
    """(i0, j0, sure, contrast): the cell the front starts at, whether the frame
    pins it down to a cell or two, and how well a SIDE-wide square fits at all:
    the share of device inside minus the share of device in the ring around it,
    over what is seen (1 = device inside, table all round; 0 = the same on both
    sides, as when the lattice is too fine). Where the frame's edge cuts the
    device, every start that covers what is seen scores the same; their middle
    is returned and sure is False."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    sat, val = hsv[:, :, 1], hsv[:, :, 2]
    device = (val < 45) | ((sat > 130) & (val > 90))  # black glass and rim, or strongly lit cells
    vote = np.where(device, 0.5, -0.5).astype(np.float32)  # unknown counts 0
    band = caption_band(img)
    if band:
        vote[band[0] : band[1]] = 0
    size = 2 * SPAN * S
    to_map = np.diag([S, S, 1.0]) @ np.array([[1, 0, SPAN], [0, 1, SPAN], [0, 0, 1.0]]) @ np.linalg.inv(H)
    flat = cv2.warpPerspective(vote, to_map, (size, size))
    n, r = SIDE * S, RING * S

    def sums(img, side):  # sum over every side x side square, by its top-left pixel
        t = cv2.integral(img)
        return t[side:, side:] - t[:-side, side:] - t[side:, :-side] + t[:-side, :-side]

    inner, outer = sums(flat, n), sums(flat, n + 2 * r)
    score = (2 * inner[r:-r, r:-r] - outer)[::S, ::S]  # inside minus ring, at whole cells
    best = score.max()
    ys, xs = np.nonzero(score >= best - 0.005 * n * n)
    i, j = xs + RING - SPAN, ys + RING - SPAN
    y, x = ys[0] * S, xs[0] * S  # the ring's top-left pixel of one best start
    seen_in, seen_out = sums(np.abs(flat), n), sums(np.abs(flat), n + 2 * r)
    k_in, k_ring = seen_in[y + r, x + r], seen_out[y, x] - seen_in[y + r, x + r]
    share_in = inner[y + r, x + r] / k_in if k_in > 0.2 * 0.5 * n * n else 0.0
    share_ring = (outer[y, x] - inner[y + r, x + r]) / k_ring if k_ring > 50 else 0.0
    contrast = float((share_in - share_ring) / 2)
    sure = bool(np.ptp(i) <= 2 and np.ptp(j) <= 2 and contrast > 0.5)
    return float(i.mean()), float(j.mean()), sure, contrast

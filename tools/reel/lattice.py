"""Fit the screen's pixel lattice in one frame.

A lit device pixel is a small square, so the corners of every sprite and letter
sit on the vertices of a regular grid seen in perspective. A homography from
vertex index (i, j) to image (x, y) pins the screen plane far better than its
edge, which is black on black. Cell (i, j) spans vertices (i, j) to (i+1, j+1).
The index origin is arbitrary here; track.py makes it steady over a shot.
"""
import cv2
import numpy as np

TOL = 0.22  # how far off a vertex, in cells, a corner may be and still count


def lit_mask(img):
    """Lit cells are saturated colour; the table, glare and captions are not."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    return ((hsv[:, :, 2] > 90) & (hsv[:, :, 1] > 70)).astype(np.uint8)


def corners(img):
    """Sub-pixel corners on and around the lit cells."""
    gray = img.max(axis=2)
    near = cv2.dilate(lit_mask(img), np.ones((7, 7), np.uint8))
    pts = cv2.goodFeaturesToTrack(gray, 4000, 0.03, 4, mask=near, blockSize=5)
    if pts is None:
        return np.zeros((0, 2), np.float32)
    stop = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 0.03)
    return cv2.cornerSubPix(gray, pts, (3, 3), (-1, -1), stop).reshape(-1, 2)


def basis(img, centre, size=256):
    """The two lattice steps near centre, u towards +x and v towards +y.
    The cell borders repeat once a cell, so the spectrum of the edge strength
    in a window peaks at the lattice's two reciprocal vectors."""
    gray = img.max(axis=2).astype(np.float32)
    x0 = int(np.clip(centre[0] - size / 2, 0, img.shape[1] - size))
    y0 = int(np.clip(centre[1] - size / 2, 0, img.shape[0] - size))
    win = gray[y0 : y0 + size, x0 : x0 + size]
    edge = np.hypot(cv2.Sobel(win, cv2.CV_32F, 1, 0), cv2.Sobel(win, cv2.CV_32F, 0, 1))
    edge = (edge - edge.mean()) * np.outer(np.hanning(size), np.hanning(size))
    mag = np.abs(np.fft.fftshift(np.fft.fft2(edge)))
    fy, fx = np.mgrid[-size // 2 : size // 2, -size // 2 : size // 2] / size
    rad = np.hypot(fx, fy)
    mag[(rad < 1 / 22) | (rad > 1 / 6.5) | (fx < 0)] = 0  # half plane: f and -f are one peak

    def peak(m):
        y, x = np.unravel_index(np.argmax(m), m.shape)
        w = m[y - 1 : y + 2, x - 1 : x + 2]
        gy, gx = np.mgrid[-1:2, -1:2]
        return np.array([fx[y, x] + (w * gx).sum() / w.sum() / size, fy[y, x] + (w * gy).sum() / w.sum() / size]), m[y, x]

    f1, top = peak(mag)
    half = mag.copy()  # a strong peak at half the frequency means f1 was a harmonic
    half[np.hypot(fx - f1[0] / 2, fy - f1[1] / 2) > 3 / size] = 0
    if half.max() > 0.5 * top:
        f1, _ = peak(half)
    cross = np.abs(fx * f1[0] + fy * f1[1]) / (rad + 1e-9) / np.hypot(*f1)
    side = mag.copy()
    side[(cross > 0.5) | (np.abs(rad - np.hypot(*f1)) > 0.35 * np.hypot(*f1))] = 0
    f2, _ = peak(side)
    u, v = np.linalg.inv(np.array([f1, f2])).T  # u.f1 = 1, u.f2 = 0, v.f2 = 1
    if abs(u[0]) < abs(v[0]):
        u, v = v, u
    return u * np.sign(u[0]), v * np.sign(v[1])


def grow(pts, u, v):
    """Index the corners outward from the middle, each from its nearest indexed
    neighbour first and from the homography so far once there is one."""
    order = np.argsort(np.hypot(*(pts - np.median(pts, axis=0)).T))
    inv = np.linalg.inv(np.column_stack([u, v]))
    got_p, got_i, Hinv = [pts[order[0]]], [np.zeros(2)], None
    for k in order[1:]:
        p = pts[k]
        if Hinv is not None:
            g = cv2.perspectiveTransform(p.reshape(1, 1, 2), Hinv)[0, 0]
        else:
            gp = np.array(got_p)
            q = int(np.argmin(np.hypot(*(gp - p).T)))
            g = got_i[q] + inv @ (p - gp[q])
        r = np.round(g)
        if np.abs(g - r).max() > TOL:
            continue
        got_p.append(p)
        got_i.append(r)
        if len(got_p) >= 30 and len(got_p) % 15 == 0:
            H, _ = cv2.findHomography(np.float32(got_i), np.float32(got_p), cv2.RANSAC, 1.0)
            if H is not None:
                Hinv = np.linalg.inv(H)
    return np.float32(got_i), np.float32(got_p)


def snap(pts, H):
    g = cv2.perspectiveTransform(pts[None], np.linalg.inv(H))[0]
    r = np.round(g)
    ok = np.abs(g - r).max(axis=1) < TOL
    return r[ok], pts[ok]


def fit(img, guess=None):
    """Homography vertex index -> image with its support, or None.
    With a guess (a homography that is right to within a cell) the corners are
    snapped to it instead of grown from scratch."""
    pts = corners(img)
    if len(pts) < 40:
        return None
    if guess is None:
        u, v = basis(img, np.median(pts, axis=0))
        idx, xy = grow(pts, u, v)
    else:
        idx, xy = snap(pts, guess)
    if len(idx) < 30:
        return None
    H, _ = cv2.findHomography(idx, xy, cv2.RANSAC, 1.0)
    for _ in range(3):
        if H is None:
            return None
        idx, xy = snap(pts, H)
        if len(idx) < 30:
            return None
        H, _ = cv2.findHomography(idx, xy, cv2.RANSAC, 1.0)
    if H is None:
        return None
    back = cv2.perspectiveTransform(idx[None], H)[0]
    rms = float(np.sqrt(((back - xy) ** 2).sum(axis=1).mean()))
    return {"H": H, "idx": idx.astype(np.int32), "pts": xy, "all": len(pts), "rms": rms}

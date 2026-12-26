"""render.py SHOT_ID : from a tracked shot, make
  rectified/SHOT-rect.mp4     the screen warped straight-on, real glow, with sound
  rectified/SHOT-cells.mp4    one flat colour per device cell, with sound
  rectified/SHOT-cells.npy    the lit map per frame (frames x cells x cells), -1 = hidden
A cell is hidden where the reel's caption band or the frame's edge covers it.
"""
import os
import subprocess
import sys

import cv2
import numpy as np

from reel import FPS, VIDEO, WORK, caption_band, frames, shots

S = 10  # output pixels per cell
PAD = 3  # cells of margin around the device
HIDDEN = (60, 44, 40)  # BGR, drawn where the screen cannot be read


def writer(path, size, start, end):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{size}x{size}",
           "-r", str(FPS), "-i", "-", "-ss", f"{start}", "-to", f"{end}", "-i", VIDEO, "-map", "0:v", "-map", "1:a",
           "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
           "-shortest", path]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def main(shot_id):
    shot = next(s for s in shots() if s["id"] == shot_id)
    t = np.load(os.path.join(WORK, "rectified", f"{shot_id}.npz"))
    i0, j0, cells = (int(x) for x in t["window"])
    i0, j0, W = i0 - PAD, j0 - PAD, cells + 2 * PAD
    Hs = dict(zip(t["n"].tolist(), t["H"]))
    out = os.path.join(WORK, "rectified", shot_id)
    rect_w = writer(f"{out}-rect.mp4", W * S, shot["start"], shot["end"])
    cell_w = writer(f"{out}-cells.mp4", W * S, shot["start"], shot["end"])
    lit_all, H = [], None
    for n, img in frames(shot["f0"], shot["f1"]):
        H = Hs.get(n, H)  # a frame with no fit keeps the last one
        to_out = np.diag([S, S, 1.0]) @ np.array([[1, 0, -i0], [0, 1, -j0], [0, 0, 1.0]]) @ np.linalg.inv(H)
        rect = cv2.warpPerspective(img, to_out, (W * S, W * S))
        seen = np.full(img.shape[:2], 255, np.uint8)
        band = caption_band(img)
        if band:
            seen[band[0] : band[1]] = 0
        seen = cv2.warpPerspective(seen, to_out, (W * S, W * S))
        core = slice(S * 3 // 10, S - S * 3 // 10)  # the middle of a cell, clear of its borders
        cell = rect.reshape(W, S, W, S, 3)[:, core, :, core].mean(axis=(1, 3))
        hidden = seen.reshape(W, S, W, S).min(axis=(1, 3)) < 255
        hsv = cv2.cvtColor(cell.astype(np.uint8), cv2.COLOR_BGR2HSV)
        lit = hsv[:, :, 2] > 90  # pale cells are lit too
        # Window glare is a flat pale sky blue; no colour the pet uses sits there.
        glare = (hsv[:, :, 0] >= 92) & (hsv[:, :, 0] <= 108) & (hsv[:, :, 1] < 130)
        lit = (lit & ~glare).astype(np.int8)
        lit[hidden] = -1
        lit_all.append(lit)
        flat = np.where(lit[:, :, None] == 1, cell, 0).astype(np.uint8)
        flat[hidden] = HIDDEN
        rect_w.stdin.write(rect.tobytes())
        cell_w.stdin.write(cv2.resize(flat, (W * S, W * S), interpolation=cv2.INTER_NEAREST).tobytes())
    for w in (rect_w, cell_w):
        w.stdin.close()
        w.wait()
    np.save(f"{out}-cells.npy", np.array(lit_all))
    print(f"shot {shot_id}: {len(lit_all)} frames, {W} x {W} cells, {W * S} px")


if __name__ == "__main__":
    main(sys.argv[1])

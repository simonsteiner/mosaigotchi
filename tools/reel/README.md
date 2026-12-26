# Reel tools

Cuts the device out of the reel that Mosaigotchi is a successor of (see the credit in the repo's README), turns its screen straight-on, and reads timings off it. The result is a reference for pacing and for what the reel shows: [NOTES.md](NOTES.md) has what was read, [docs/reel-gaps.md](../../docs/reel-gaps.md) what we do with it.

## What is in the repo and what is not

- **Here, committed:** the scripts, the shot list (`shots.tsv`), the crop boxes (`crops.tsv`), the corners marked by eye for two shots (`outline/`), and the notes. All of it is our own work about the reel.
- **Never committed:** the reel itself and everything made from it (clips, straightened videos, decoded pictures, sheets of frames). It is another creator's footage. The scripts write it to `experiments/reel/`, which git ignores, or to `$REEL_WORK`.

## Run it

Needs `ffmpeg` and `uv`. Get the reel as an mp4 yourself; the scripts expect the 85.8 s, 720 x 1280, 30 fps file (2,572 frames) and say so when the file differs.

```bash
tools/reel/run.sh path/to/the/reel.mp4   # everything: about six minutes
```

That makes, under `experiments/reel/`:

- `clips/NN-kind.mp4`: one cropped clip per device shot, sound kept, and `device-shots.mp4`, all of them back to back.
- `rectified/NN-rect.mp4`: the screen straight-on, with sound. `NN-cells.mp4`: one flat colour per device cell. `NN-compare.mp4`: the clip and both side by side.
- `rectified/NN-beats.tsv`, `NN-bursts.tsv`: cells switched per frame, and each burst of change with the still time after it. `all-bursts.tsv` joins them.
- `rectified/all-rect.mp4`, `all-cells.mp4`: all 25 device shots back to back (54.6 s).
- `work/qa-rect.png`, `work/qa-cells.png`: four moments of every shot, to check by eye that each sits square in its window.

Single steps, once `run.sh` has made the environment (`py=experiments/reel/.venv/bin/python`):

```bash
tools/reel/all.sh --keep-tracks          # render, log and join again without tracking
$py -I tools/reel/track.py 18            # one shot: the lattice, frame by frame
$py -I tools/reel/outline.py 23          # one hand-held shot, from its marked corners
$py -I tools/reel/render.py 18           # one shot: the straightened and the cell video
$py -I tools/reel/beats.py 18            # one shot: the change log
$py -I tools/reel/moments.py 18 4        # a shot as numbered frames, to read events off
$py -I tools/reel/cadence.py             # repeated camera frames, gaps between screen changes
$py -I tools/reel/probe.py 31.0          # one frame's fit, drawn into work/probe.png
```

## How it works

- **A plane, not a camera.** The screen is flat, so one homography per frame is all there is to find. No 3D solve.
- **The screen's own pixels are the marker.** `lattice.py` takes the corners of the lit cells as vertices of a grid seen in perspective: the grid step comes from the spectrum of the cell borders, the corners are numbered outward from the middle, and a homography is fitted to them.
- **`track.py` walks a shot** from its best frame both ways, laying each frame's lit cells on the frame before. It checks the scale of the first fit by refitting finer and coarser, since lettering two cells wide reads as a grid twice as coarse. A frame with no usable fit is carried by the motion of the case and the table, or blended between its neighbours.
- **`front.py` finds the device's front,** a square of 69 cells in every shot, without looking at the screen. It names cell (0, 0) and catches the walk slipping by whole cells where the picture repeats or swaps.
- **`outline.py` is for the shots the lattice cannot read:** the device's corners are marked by eye on a few keyframes (`outline/NN.tsv`, read off `keyframe.py`'s ruled frames) and optical flow follows the device between them.
- **`render.py` and `beats.py`** warp each frame to 10 px a cell, decide per cell whether it is lit, and log what changes.

## Limits

- Timings are good to one frame (33 ms). About half the shots were filmed at 25 fps and converted, which makes it 40 ms there (`cadence.py` shows which).
- The reel's own overlays are in the picture and count as change. Cells under its subtitles are drawn slate and not counted. A finger reads as lit cells.
- In the table shots 99 of 1,437 frames have no fit of their own and are carried or blended (`carried` in `NN.npz`).
- Hand-held shots: 08 and 15 drift by a cell or two, 23 and 29 are good to about a cell. Their burst logs are one long burst; step through the video instead.
- A slip of one or two cells is below what `front.py` can see.

## Another video

The method is general. Three files describe this one reel and have to be made again:

1. **`shots.tsv`.** Find the cuts (`ffmpeg -i V -vf "select='gte(scene,0)',metadata=print" -f null -` prints a score per frame), look at them with `shotsheet.sh` and `strip.sh`, and write one row per shot: id, start, end, kind (`table`, `hand`, `face`, `render`), and what it shows in your own words.
2. **`crops.tsv`.** `crop.py` finds the dark case against the table; boxes it gets wrong go in its `BY_EYE`.
3. **`outline/NN.tsv`,** only for shots `track.py` gets wrong: `keyframe.py NN 0 10 20` draws frames with a ruler, the corners go in the file, `keyframe.py NN --check` draws them back.

These are this reel's too:

- **The device:** `SIDE` in `front.py` is its front in cells.
- **The frame rate:** `FPS` in `reel.py`; `shotsheet.sh` reads it from there.
- **The frame size,** 720 x 1280: `W, H` in `crop.py`, the rows `caption_band` looks at in `reel.py`, the rows `probe.py` prints, and the row of the time label in `strip.sh` and `shotsheet.sh`.
- **Where the device is small:** `VIEW` in `keyframe.py` zooms in on four shots; any other shot is drawn whole.

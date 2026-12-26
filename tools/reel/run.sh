#!/usr/bin/env bash
# run.sh VIDEO : from the reel's file to the straightened clips, in one go.
# Makes the work folder (experiments/reel, or $REEL_WORK) with a Python environment,
# the cropped clips, the tracks, the straightened videos, the timing logs and two
# sheets to check the result by eye. Needs ffmpeg and uv. Nothing it makes is committed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${REEL_WORK:-$here/../../experiments/reel}"
video="${1:?usage: tools/reel/run.sh path/to/the/reel.mp4}"
for tool in ffmpeg uv; do command -v "$tool" >/dev/null || { echo "run.sh needs $tool" >&2; exit 1; }; done

mkdir -p "$work/source"
[ "$video" -ef "$work/source/reel.mp4" ] || cp "$video" "$work/source/reel.mp4"
# The shot list, the crop boxes and the marked corners were made from this exact file.
want=a8985216ca27831302c3c1884c15279e4a8782a49eae960104387a9c0bf6d04a
got=$(sha256sum "$work/source/reel.mp4" | cut -d' ' -f1)
[ "$got" = "$want" ] || echo "note: this is not the file shots.tsv was made from; check the cuts with strip.sh" >&2

py="$work/.venv/bin/python"
[ -x "$py" ] || uv venv --python 3.12 "$work/.venv"
# On every run, so that an install that failed half way is repaired by the next one.
uv pip install --python "$py" --only-binary :all: --require-hashes -r "$here/requirements.txt"
# The scripts import each other, and run with -I so Python loads nothing from beside the video.
echo "$here" >"$("$py" -I -c 'import sysconfig; print(sysconfig.get_paths()["purelib"])')/reel-tools.pth"

"$here/cut.sh"
"$here/all.sh"
"$py" -I "$here/qa.py"
echo "done: $work/rectified, and $work/work/qa-rect.png to look at"

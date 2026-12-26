#!/usr/bin/env bash
# all.sh : track, render and log every table and hand-held shot, then join the results:
# rectified/NN-compare.mp4 (clip | straight-on | cells), all-rect.mp4, all-cells.mp4, all-bursts.tsv.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${REEL_WORK:-$here/../../experiments/reel}"
py="$work/.venv/bin/python"
ids=$(awk -F'\t' '$4=="table"||$4=="hand"{print $1}' "$here/shots.tsv")
mkdir -p "$work/rectified"
: >"$work/rectified/rect.txt"
: >"$work/rectified/cells.txt"
for id in $ids; do
  kind=$(awk -F'\t' -v id="$id" '$1==id{print $4}' "$here/shots.tsv")
  if [ "${1:-}" != "--keep-tracks" ]; then
    if [ -f "$here/outline/$id.tsv" ]; then "$py" -I "$here/outline.py" "$id"; else "$py" -I "$here/track.py" "$id"; fi
  fi
  "$py" -I "$here/render.py" "$id"
  # Not through head: a long shot prints more than a pipe holds, and beats.py would die writing to a closed one.
  said=$("$py" -I "$here/beats.py" "$id")
  printf '%s\n' "${said%%$'\n'*}"
  ffmpeg -nostdin -v error -y -i "$work/clips/$id-$kind.mp4" -i "$work/rectified/$id-rect.mp4" -i "$work/rectified/$id-cells.mp4" \
    -filter_complex "[0:v]scale=-2:750[a];[a][1:v][2:v]hstack=3[v]" -map "[v]" -map 0:a \
    -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -c:a copy "$work/rectified/$id-compare.mp4"
  echo "file '$id-rect.mp4'" >>"$work/rectified/rect.txt"
  echo "file '$id-cells.mp4'" >>"$work/rectified/cells.txt"
done
for kind in rect cells; do
  ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$work/rectified/$kind.txt" -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k "$work/rectified/all-$kind.mp4"
  rm "$work/rectified/$kind.txt"
done
head -1 "$work/rectified/${ids%%$'\n'*}-bursts.tsv" >"$work/rectified/all-bursts.tsv"
for id in $ids; do tail -n +2 "$work/rectified/$id-bursts.tsv" >>"$work/rectified/all-bursts.tsv"; done

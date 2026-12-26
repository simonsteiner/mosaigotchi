#!/usr/bin/env bash
# cut.sh : one cropped clip per device shot (shots.tsv + crops.tsv), sound kept,
# and device-shots.mp4, all of them back to back at full frame.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${REEL_WORK:-$here/../../experiments/reel}"
src="${REEL_VIDEO:-$work/source/reel.mp4}"
mkdir -p "$work/clips"
fc=""
n=0
while IFS=$'\t' read -r id x y w h; do
  [ "$id" = id ] && continue
  row=$(awk -F'\t' -v id="$id" '$1==id{print $2, $3, $4}' "$here/shots.tsv")
  read -r a b kind <<<"$row"
  ffmpeg -nostdin -v error -y -ss "$a" -to "$b" -i "$src" -vf "crop=$w:$h:$x:$y" \
    -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k "$work/clips/$id-$kind.mp4"
  fc="$fc[0:v]trim=$a:$b,setpts=PTS-STARTPTS[v$n];[0:a]atrim=$a:$b,asetpts=PTS-STARTPTS[a$n];"
  n=$((n + 1))
done <"$here/crops.tsv"
cat=""
for k in $(seq 0 $((n - 1))); do cat="$cat[v$k][a$k]"; done
ffmpeg -nostdin -v error -y -i "$src" -filter_complex "$fc${cat}concat=n=$n:v=1:a=1[v][a]" -map "[v]" -map "[a]" \
  -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k "$work/device-shots.mp4"

#!/usr/bin/env bash
# shotsheet.sh BOUNDS_FILE : one row of six frames per shot, to label the shots by eye
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${REEL_WORK:-$here/../../experiments/reel}"
fps=$(awk '$1=="FPS"{print $3}' "$here/reel.py")
i=0
while read -r a b; do
  i=$((i + 1))
  sel=$(awk -v a="$a" -v b="$b" -v fps="$fps" 'BEGIN{n0=int(a*fps+0.5)+1;n1=int(b*fps+0.5)-2;for(k=0;k<6;k++){n=int(n0+(n1-n0)*k/5);printf "%seq(n\\,%d)",(k?"+":""),n}}')
  ffmpeg -nostdin -v error -y -i "${REEL_VIDEO:-$work/source/reel.mp4}" -vf "select='$sel',drawtext=text='$i  %{pts}':x=6:y=1190:fontsize=72:fontcolor=yellow:box=1:boxcolor=black@0.8,scale=144:256,tile=6x1" -frames:v 1 "$work/work/row-$(printf %02d $i).png"
done < "$1"

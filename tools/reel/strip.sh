#!/usr/bin/env bash
# strip.sh START END EVERY_NTH_FRAME COLS OUT : a labelled strip of frames from the reel
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${REEL_WORK:-$here/../../experiments/reel}"
ffmpeg -nostdin -v error -y -i "${REEL_VIDEO:-$work/source/reel.mp4}" -vf "select='between(t,$1,$2)*not(mod(n,$3))',drawtext=text='%{pts}':x=6:y=1200:fontsize=64:fontcolor=yellow:box=1:boxcolor=black@0.8,scale=108:192,tile=$4x1" -frames:v 1 "$5"

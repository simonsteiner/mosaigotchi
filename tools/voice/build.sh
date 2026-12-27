#!/usr/bin/env bash
# Builds the pet's voice into public/voice/<version>/ from pinned sources:
# the speech engine (C to WebAssembly) with our patch, and its two data files.
#
#   tools/voice/build.sh 1            # the version speech.ts names (BASE)
#
# Needs git, curl, gzip and podman or docker. Everything downloaded is
# built inside containers; the compiler's has no network.
set -euo pipefail
cd "$(dirname "$0")/../.."

version=${1:?usage: tools/voice/build.sh VERSION}
out=$PWD/public/voice/$version
work=$PWD/experiments/voice-build
box=$(command -v podman || command -v docker)

STARCHY=c7f84ebad1891c9a0b012e9367cb75f98efe5a01
TINY_VOCA=f55334983d4fbce523bb51b0bc01e190f3453b40
MODEL=6656fde34e341069bf168724e19e4044bd733fb3
EMSDK=docker.io/emscripten/emsdk@sha256:90b757eb11fa9a0e3ce4d2d9f76d932a56018e4accc37b5a28b2783751e60eb7
PYTHON=docker.io/library/python@sha256:c0f2c86bffc717a7b42cb53ff6022ff5f51f25f355ef496fca4b06b316e78fcd # 3.12-slim
HF=https://huggingface.co/oddadmix/micro-voca-english/resolve/$MODEL

checkout() { # url commit folder
  [ -d "$3" ] || git clone -q "$1" "$3"
  git -C "$3" checkout -q --force "$2"
  git -C "$3" clean -qfdx
}

mkdir -p "$work/model/phonemizer" "$out"
checkout https://github.com/thingino/starchy "$STARCHY" "$work/starchy"
checkout https://github.com/n4ze3m/tiny-voca "$TINY_VOCA" "$work/tiny-voca"
git -C "$work/starchy" apply "$PWD/tools/voice/starchy.patch"

# Under its own name only once it is whole, and then checked every time.
while read -r sum file; do
  if [ ! -s "$work/model/$file" ]; then
    curl -sSfL -o "$work/model/$file.part" "$HF/$file"
    mv "$work/model/$file.part" "$work/model/$file"
  fi
  echo "$sum  $work/model/$file" | sha256sum -c --quiet
done <<'SUMS'
acca13cec5d10e59acafa2baf11aef640274c3fe838284e654e2a9caa1f49955 micro-voca-english.pt
3fc930345c6b3cabc533981c4b212fa309eec83913fcdbd42919338270d64b06 phonemizer/lexicon.tsv
864763dbd558a864950266b2c30627f1cad203e75062ee842ee63c653e823b75 phonemizer/align.json
c518fd839ea0109c0b2b4f778c17506bf0d7653557b8b8c97a4c8dd9883d4432 phonemizer/g2p.json
eb3fd519ff00e72d850928d2fccb968adc36134bca2f3bda09de7e794c2ed01b phonemizer/g2p.npz
9c3a96fcdf79fa27d1b3686dc6a507c37e4f754966928608ee9ddb617ba39192 phonemizer/homographs.json
SUMS

# What a container makes belongs to root under a rootful docker, and the next
# run could not clean it up: each gives it back to the folder's owner.
"$box" run --rm --network=none -v "$work/starchy:/src" -w /src "$EMSDK" \
  sh -ec 'trap "chown -R $(stat -c %u:%g /src) /src" EXIT
  mkdir -p out && sh starchy/build.sh wasm out/starchy >/dev/null'

# All eight voices; upstream's own file holds one.
"$box" run --rm -v "$work:/w" -w /w/starchy -e TINY_VOCA_DIR=/w/tiny-voca "$PYTHON" sh -ec '
  trap "chown -R $(stat -c %u:%g /w) /w" EXIT
  pip install -q --root-user-action=ignore --index-url https://download.pytorch.org/whl/cpu torch==2.9.0
  pip install -q --root-user-action=ignore numpy==2.5.5 soundfile==0.13.1
  python tools/export.py --checkpoint /w/model/micro-voca-english.pt \
    --lexicon /w/model/phonemizer/lexicon.tsv --test-voice 0 --bits 4 --output out
  python tools/pack_phonemizer.py /w/model/phonemizer out/phonemizer.bin --compact'

cp "$work/starchy/out/starchy.js" "$work/starchy/out/starchy.wasm" "$out/"
chmod 644 "$out"/starchy.*
# The page unpacks these itself: Pages compresses no file of their kind.
gzip -9nc "$work/starchy/out/tvoca.bin" >"$out/voices.tvq.gz"
gzip -9nc "$work/starchy/out/phonemizer.bin" >"$out/phonemizer.bin.gz"
cp "$work/starchy/LICENSE" "$out/LICENSE.txt"
cp "$work/starchy/data/LICENSE.cmudict" "$out/LICENSE.cmudict.txt"
{
  cat "$work/starchy/NOTICE"
  echo
  echo "Changed for Mosaigotchi: voices can be mixed, moved in pitch and flattened,"
  echo "and a line can be measured before it is spoken (tools/voice/starchy.patch in"
  echo "https://github.com/simonsteiner/mosaigotchi). LICENSE.homograph-data is the"
  echo "Apache License 2.0, as in LICENSE.txt."
} >"$out/NOTICE.txt"
ls -l "$out"

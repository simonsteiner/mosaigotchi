# The pet's voice

The files under `public/voice/` are built here: a small speech engine in WebAssembly and its two data files. The page loads them in a worker (`src/hal/speechWorker.ts`) and no line leaves the browser. Why this engine and not another: [docs/voice-research.md](../../docs/voice-research.md).

## What it is made of

| Part | From | Licence |
|---|---|---|
| Engine and phonemiser, C | [starchy](https://github.com/thingino/starchy) with `starchy.patch` | Apache-2.0 |
| Model, eight voices | [micro-voca-english](https://huggingface.co/oddadmix/micro-voca-english) | Apache-2.0 |
| Word list | CMUdict | BSD style |

The pins are at the top of `build.sh`. The licence texts and the notice ship beside the files.

## The patch

Upstream's browser build speaks in one voice and takes a speed. Ours adds two calls:

- `starchy_voice(a, b, share, shift, widen)`: mixes two of the eight voices, moves the pitch and scales the melody.
- `starchy_measure(text, speed)`: how long a line would take, from the text encoder and the durations alone. The worker speaks a line faster when it would outlast its scene.

## Building

```bash
tools/voice/build.sh 1   # into public/voice/1/, needs podman or docker
```

It takes a few minutes and some 2 GB of downloads the first time, kept in `experiments/voice-build/`. The same pins give the same bytes.

**Changed files need a new number.** Browsers keep them for a year (`public/_headers`), so build into the next folder and raise `BASE` in `src/hal/speech.ts`. Keep the folder before it until the next change: a page that was open during the deploy still asks for it, and Pages answers a missing file with the start page, which the browser would then keep for a year under that name.

## Changing how the voices sound

That needs no build. The tones (which voices are mixed, and how loud), what the dials do and the ready-made voices are all in `src/engine/voices.ts`.

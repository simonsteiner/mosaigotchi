# A local voice for the pet

Research of 27 December 2026 on how the pet can speak without a line leaving the owner's machine.

**Decided the same day:** starchy, with a voice per pet, as recommended below. It is built in `tools/voice/`, and `speechSynthesis` is gone. "Today" below is the state before that. Two things came out differently: the voices went about a quarter faster, and pace did become a free choice, because a line that would outlast its scene is now spoken faster.

Each claim is **measured** (tried here), **source** (the linked page or code says so) or **inferred** (our reading).

## Answer

**Ship our own small voice and stop using `speechSynthesis`.** The candidate is [starchy](https://github.com/thingino/starchy/tree/c7f84ebad1891c9a0b012e9367cb75f98efe5a01): a 2.3M parameter neural voice with its own phonemiser, in portable C, built to WebAssembly. It is Apache-2.0 throughout, 4.0 MB raw (2.4 MB with brotli), and starts speaking after about 60 ms on a desktop. Babble stays, for the seconds before it has loaded and for when it cannot run.

**Runner-up:** record the 62 fixed lines as clips (about 350 KB) and babble the owner's takes.

**Whatever is chosen, today's fallback breaks the "nothing is sent" rule and should go.** It affects real setups, see question 1.

## What the pet says

Measured by reading every script:

- There are 64 spoken beats, 62 distinct lines, 300 words, 167 different ones.
- **No spoken line holds the pet's name,** the battery or the time away: `{N}`, `{B}` and `{T}` appear only in captions, subs and cards. A name is spoken only if the owner types it into a take.
- The owner's takes ("has a take") are the only free text. A take is always on the screen in full while it is spoken.
- 34 of the 62 lines are on the screen word for word at some point in the scene, 14 mostly, 14 hardly or not at all.

## 1. What `localService` promises

The [spec](https://webaudio.github.io/web-speech-api/#dom-speechsynthesisvoice-localservice) says only that it is true for "a local speech synthesizer" and false for a remote one. Each browser fills it in its own way:

| Browser | What the flag is worth |
|---|---|
| Chrome, desktop | Honest. Its own "Google ..." voices are [declared remote](https://github.com/chromium/chromium/blob/083d898ded88673d370ded9def5695be77889e12/chrome/browser/resources/network_speech_synthesis/mv3/manifest.json); the system's voices are local (source) |
| Chrome, Android | **Worth nothing.** The [Android backend](https://github.com/chromium/chromium/blob/083d898ded88673d370ded9def5695be77889e12/content/browser/speech/tts_android.cc) never sets the remote flag, so every voice reads as local. It passes only a language on, and the phone's engine picks the voice (source). Android has voices that [need the network](https://developer.android.com/reference/android/speech/tts/Voice#isNetworkConnectionRequired()), and Chrome does not ask (inferred) |
| Edge, desktop | Honest here: the "Online (Natural)" voices read as remote (measured). Their text [goes to Microsoft](https://learn.microsoft.com/en-us/microsoft-edge/privacy-whitepaper), which says it deletes it after conversion (source) |
| Edge, Android | [No voices at all](https://github.com/readium/speech/blob/main/docs/WebSpeech.md) (source, may be dated) |
| Safari, all of iOS | [Always true](https://github.com/WebKit/WebKit/blob/90f426680d05b228b93c07012676a07450fb6814/Source/WebCore/platform/cocoa/PlatformSpeechSynthesizerCocoa.mm), and only system voices are listed (source) |
| Firefox | True for system voices on desktop; on Android it [passes the system's network flag on](https://github.com/mozilla-firefox/firefox/blob/75dd3802a34c6708624dc36b508ed5899d22d790/dom/media/webspeech/synth/android/SpeechSynthesisService.cpp) (source) |

What four browsers listed here (measured, fresh profiles, Windows with German and French voices):

| Browser | Local English voices | What `pickVoice` takes today |
|---|---|---|
| Chrome 158, Linux | none (no local voice in any language) | "Google US English": **online** |
| Edge 159, Windows | none | "Microsoft William ... Online": **online** |
| Chrome 159, Windows | none | a local German or French voice, reading English |
| Firefox 162, Windows | one (Zira) | Zira |

**Is "local voices only, else babble" good enough? No.** On Chrome for Android, which has [about 41% of all page views](https://gs.statcounter.com/browser-version-market-share), the filter lets everything through and guarantees nothing.

**How many would hear babble?** I found no figure and will not invent one. By platform: Apple devices speak. Chrome on Linux babbles unless started with [a special switch](https://github.com/chromium/chromium/blob/083d898ded88673d370ded9def5695be77889e12/content/browser/speech/tts_linux.cc), and so does Edge on Android. Windows depends on the installed languages: three of the four browsers above would have babbled. The pet would also sound different on every system.

## 2. Voices we could ship

Quality is how many words a speech recogniser (Whisper small.en) got wrong over our 62 lines: lower is clearer. It measures clarity, not charm; for that, listen to the samples.

| Option | Download | First sound, desktop | Words wrong | Licence problem | State |
|---|---|---|---|---|---|
| **starchy** (neural) | 4.0 MB, 2.4 MB brotli | 55 to 65 ms median, 150 ms worst; 17 MB memory | **2.7%** | none found | Days old, 1 star |
| **Recorded clips** | 0.35 MB (Opus, all 62) | none | as the voice used | that of the voice used | Ours |
| eSpeak NG (formant) | 24 MB with all languages; a [phoneme-only build](https://github.com/xenova/phonemizer.js) is 0.7 MB brotli | 4 ms for a whole line | 9.6% | **GPL-3.0** | Active |
| [formant-tts](https://github.com/PrakharSaxena24/formant-tts/tree/87261ce6f322048903d17b1064a2605f9ea7aa37) (formant, JS) | 69 KB, 18 KB brotli | 10 ms for a whole line | 25.6% | MIT in README, no licence file | One author, two commits |
| [SAM](https://github.com/discordier/sam) (1982, JS) | 21 KB, 10 KB brotli | 6 ms for a whole line | 43.5% | **no licence at all** | Finished |
| Piper, `amy-low` | 63 MB + runtime | 60 to 140 ms native | not run | **GPL-3.0** engine | Active |
| Kokoro 82M, 8 bit | 92 MB + runtime | 1.1 to 1.8 s native | not run | eSpeak inside `kokoro-js` | JS package from May 2025 |
| Kitten Nano 0.8, 8 bit | 24 MB + 3 MB voices + runtime | not run | not run | browser demos use eSpeak | Active |
| Kitten 2 Pico, 4 bit | 4 MB + 2 MB voices + 6 MB word data + runtime | not run | not run | check, see 3 | New |
| [sanoTTS](https://github.com/Ampixa/sanoTTS) | 0.05 to 3.4 MB + phonemiser | not run | not run | **GPL-3.0** (eSpeak) | Very active |

- Sizes and times are measured, except sanoTTS (source) and the "+" parts, which are file sizes from the model pages. "Runtime" is ONNX Runtime Web: 14.8 MB raw, 2.8 MB brotli.
- starchy ran in Chrome, Edge and Firefox with near-equal times, at about 18 times real time, on one thread. **No phone and no Safari was tested.** With the processor held to a quarter of one desktop core, the first sound took 240 ms median and 660 ms at worst; at an eighth, 500 ms and 1.4 s.
- formant-tts and SAM fail on our words: "soup" comes out as "sowp", and the recogniser heard "pigeons know things" as "we can smell sins". Fixed lines could be spelled out by hand, takes could not.
- Also seen, not tried: [Chotu](https://github.com/KingNish24/chotu-tts) and [minTTS](https://github.com/klknn/mintts), both under 1 MB plus a runtime, and [Phonon](https://github.com/fusor-rs/phonon-wasm), 46 MB.

**Timing.** At normal speed, 5 of the 64 beats last a little longer than the scene gives them, by 30 to 540 ms (measured). A speed of 1.2 fits them all.

## 3. Licences

| Part | Licence | For us |
|---|---|---|
| starchy, engine and phonemiser | Apache-2.0, with a [NOTICE](https://github.com/thingino/starchy/blob/c7f84ebad1891c9a0b012e9367cb75f98efe5a01/NOTICE) | Fine: keep `LICENSE` and `NOTICE` |
| Its model, [micro-voca](https://huggingface.co/oddadmix/micro-voca-english) | Apache-2.0, trained on synthetic voices | Fine. The card does not name the system that made the training voices, a small open question |
| Its word list (CMUdict) | BSD style | Fine: keep the notice |
| eSpeak NG | GPL-3.0 or later | Avoid in the page |
| Piper today ([piper1-gpl](https://github.com/OHF-Voice/piper1-gpl)) | GPL-3.0, each voice has its own terms | Avoid. The older MIT repo is archived |
| `phonemizer` on npm, used by `kokoro-js` | labelled Apache-2.0, but it is eSpeak NG compiled | Treat as GPL (inferred) |
| Kitten models | the cards say Apache-2.0; the [repo](https://github.com/KittenML/KittenTTS#license) warns that model terms may differ | Check the exact model |
| SAM | none; its [README](https://github.com/discordier/sam#license) names SoftVoice as the owner | Do not ship |

**Why GPL matters:** MIT code may join a GPL program, but the combined page would then have to go out under the GPL, and our NonCommercial art cannot. Keeping the engine in a separate worker might count as a separate program; that is a legal argument I would not lean on (inferred).

**The sound a program makes is not covered by its licence** ([GPL FAQ](https://www.gnu.org/licenses/gpl-faq.html#WhatCaseIsOutputGPL)), so clips could be made even with a GPL engine.

A shipped voice adds a third licence next to our MIT and CC BY-NC-SA, to be named wherever the licence is stated (`AGENTS.md` lists the four places).

## 4. On the device

A trade-off, not a requirement:

| Option | On an ESP32-class board |
|---|---|
| starchy's family | A sister model twice the size [speaks on an ESP32-S3](https://github.com/ngxson/tiny-voca-esp32s3/tree/272c24d6842925e659009912ba405b3bc7fb0fa2), phonemiser included, about a second after a short sentence is entered. It needs about 11 MB of flash and 8 MB of PSRAM (source). Our smaller model has no ESP32 build yet; the C code shares its origin |
| Clips | Any board with 350 KB of flash and an Opus decoder; takes are babbled |
| formant-tts, SAM | Small enough for any ESP32. SAM [has a port](https://github.com/earlephilhower/ESP8266SAM); formant-tts would need one |
| sanoTTS | 2.6 times real time on an ESP32-S3 (source), but text must become phonemes elsewhere |
| Browser voices, Kokoro, Piper | No |

If the device has to be a small, cheap chip, clips win. If it is an S3 with 8 MB of PSRAM, the same voice can probably run in both places (inferred).

## 5. A better babble

It is serious as a fallback, and weaker as the only voice.

- **For it:** tiny, instant, ours, the same everywhere, easy to port, and in keeping with the genre. I made samples with nonsense syllables that follow each line's rhythm.
- **Lost:** 14 lines would be gone, among them "Pat me. This is not a drill.", "Not the snacks!", "I have wilted. Water me with praise." and "I am very calm about this." Another 14 would lose their second half. The scenes still make sense; the deadpan half of the joke goes.
- **To recover it** those lines would have to go on the screen, within the 12 character limits. That means rewriting around 28 lines.

## 6. What it takes in practice

| Topic | starchy | Others |
|---|---|---|
| [Pages limit](https://developers.cloudflare.com/pages/platform/limits/), 25 MiB a file | Largest file 2.0 MB | Kokoro and Piper are over it |
| Cross-origin isolation headers | Not needed: one thread (measured without them) | ONNX Runtime needs them for threads |
| Content security policy | Ours sets no `script-src`, so nothing blocks WebAssembly. A stricter one needs `'wasm-unsafe-eval'` | Same |
| Third party requests | None: it loads the four files we serve | `kokoro-js` fetches its model from Hugging Face and its runtime from jsDelivr unless told otherwise |

- **Loading:** fetch after the first touch, when sound is allowed anyway, and babble until it is ready. Loading and starting took about 35 ms once downloaded.
- **Caching:** Pages makes browsers revalidate by default. Put a version in the folder name and add a `_headers` rule with a long `max-age` and `immutable`.
- **Compression:** check that Cloudflare compresses the `.bin` files. If it does not, the download is 4.0 MB and not 2.4.
- **Guard:** adding `connect-src 'self'` to the policy would make the browser enforce the rule for our scripts. It does not cover `speechSynthesis`, one more reason to drop that.

## 7. A voice for each pet

Yes, the owner can choose the pet's voice as they choose its look, and it costs almost nothing in size. In this model a voice is two rows of 128 numbers, added in at [two places](https://github.com/thingino/starchy/blob/c7f84ebad1891c9a0b012e9367cb75f98efe5a01/engine/tv.c#L755) in the C code. All eight voices are 8 KB, and **two can be mixed into a new one** by averaging their rows (measured, in the original model, not yet in the browser build).

| Knob | What it does | Needs |
|---|---|---|
| Voice | One of the eight, or a mix | A new export with all eight |
| Pitch | Higher or lower, same speaker | The C patch below |
| Delivery | From flat to lively | The C patch below |
| Size | A smaller or bigger creature | Nothing: playback speed |
| Pace | Slower or faster | Nothing, but see below |

I made a voice for each of the ten starter pets, six of them mixes. The recogniser got 8 of 764 words wrong, nearly all of them spelling ("seatbelts"), so mixing did not cost clarity.

**Pace should not be a free choice.** The scenes are timed: at 0.72 and 0.85 of normal speed, 27 and 26 of the 64 beats ran past their time, against 4 to 13 for the other eight pets. A test like the one for captions could hold each voice to its scenes.

How it would fit the code (inferred):

- **Three fields in the creator:** voice, pitch and delivery, each a short list with neutral names that never say who a voice is for. The saved look, the form and Shuffle follow from the table of look fields.
- **One exception is needed:** the creator marks options that do not change the picture, and a voice never does.
- **`say` has to carry the voice.** The guest on a visit is one of the starter pets, so it would speak with its own voice.
- **On a device** it is the same 8 KB of numbers.

**This separates the options.** Recorded clips would need a set per voice (0.35 MB each) and allow no mixing; only pitch could still be changed on playback. Babble can vary in pitch and speed only.

## Recommendation and its costs

Ship starchy, copied into the repo at a pinned commit and served by us, in a worker behind the existing `Voice` interface. The engine does not change.

- **3.5 MB of data in git,** plus a build step with Emscripten for whoever changes the C code.
- **A small patch in C.** The browser build has no pitch control, and our scripts use pitch (0.8 to 1.6). Changing playback speed works today and is in one sample. A flat, slow delivery needs a pitch and pitch range setting, which the model supports and the engine does not pass on.
- **The voice has to be chosen.** The published build holds only the "news, female" voice. The model has eight; more of them means running its export script again.
- **It is very young.** starchy's browser build is eight days old, from a project with one star. We would own our copy. The code is plain C and the model is a separate file, so a better one of its family can replace it.
- **It must be tried on a real iPhone and a cheap Android phone** before the old path is removed. Failure means babble, not silence.

**Choose the runner-up instead if** 2.4 MB or a young dependency is too much. Clips cost 0.35 MB for one voice, need no engine in the page, and are the easiest thing to put on a device. In exchange, the pet babbles the owner's own takes, a voice per pet is mostly out, and every copy change needs a new recording. The same model can make the clips, so this path can grow into the other.

**Before either:** make `pickVoice` refuse voices without `localService`, and babble when no local English one is left. That stops the known leaks on desktop. It cannot vouch for Android.

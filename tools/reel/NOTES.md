# Notes on the reel

What the reel shows and how it is paced, read off the straightened clips on 2026-12-26. Described in our own words: none of its lines are quoted, and its frames are not in the repo. `moments.py` makes the sheets of numbered frames these notes were read from.

## Shot by shot

Times are seconds in the reel. "Says" is the gist of the narration, which the reel shows as subtitles.

| Shot | Time | Says | The screen shows |
|---|---|---|---|
| 01, 03, 05 | 0.0, 3.6, 6.9 | A pet version of its maker, made as a gift; always hungry, needy, insecure | The pet alone, small, centred. No caption, no meters. It blinks. |
| 02, 14 | 2.1, 19.6 | It will love you | A love line on top, a smiling pet, one heart circling it on a ring path. |
| 04 | 4.5 | (the title) | A title card of three words, one line at a time. |
| 06 | 9.5 | Insecure | A two line mood caption over a sad pet. |
| 07, 08 | 11.2 | A body gag | The pet flaps, a cloud grows behind its head over about a second, its eyes go wide. |
| 09 | 14.0 | Feed it | A hunger gauge: an arc over the head with a red zone and a needle. A finger is on the screen. |
| 10 | 15.0 | Mess up its hair | A prompt whose second line changes once, hair that goes from neat to spiky in two steps, then a result line and a heart circling. No finger in the shot. |
| 11, 12, 13 | 16.6 | Pretend to like its poetry | A question with two buttons, the left one blinking. The right one is pressed. A one word card. Then the pet lying down, crying, a word blinking. |
| 15 | 22.4 | It brings flowers it should not have | The pet holds a bunch of flowers; the caption swaps between two lines. Hearts. |
| 16 | 24.5 | A spin trick | A caption and a spinning animation below the waist. |
| 17 | 27.8 | (none) | A dance: the pet sways, notes float left and right. |
| 18 | 29.2 | A playdate with another pet | A second pet walks in, both reach out, fists meet, a flash, then one word each in turn above their heads. Both at full size, cut off by the screen edge. |
| 19 | 34.6 | (none) | A four line card that builds. The fireworks are the reel's overlay. |
| 20 | 37.6 | Shake it | A scream above the pet, wavy lines over the head, the pet thrown about. |
| 21 | 41.0 | (none) | A caption, then a cake that rises from the floor and pushes the pet out, then the prompt to blow, with two arrows and a label for the microphone. |
| 22 | 44.8 | (none) | Device turned mic up: the whole picture turns with it, progress words while blowing, the arrows now point up. |
| 23 | 47.4 | (none) | The success card: two big words flashing, the candles' smoke blown aside, sparks. |
| 24 | 50.0 | The device it runs on | A status line over an idle pet that blinks once. The callout is the reel's overlay. |
| 25 | 52.7 | The device | A product render, not the device. Its screen shows a flirting gag with one heart. |
| 26 | 57.0 | How it was coded | The pet at a laptop, code characters floating around it. |
| 27, 28, 29, 37 | 59.4, 61.2, 63.2, 84.5 | The battery is low; it complains until plugged in | A battery line in red, the pet with half shut eyes and a frown. |
| 30 | 65.3 | You can break up with it | A menu: six icons in a ring around the pet, tapped directly. Then three questions in a row: the bust, a face close-up with the buttons swapped, a closer close-up with two stacked buttons, the top one with a long label. |
| 31 | 69.7 | (none) | The pet with a suitcase walking slowly right, in rain that splashes on a floor line. |
| 32 | 74.1 | You can get a new one | A card asking whether to get a new one, two buttons. |
| 33, 34, 35 | 76.0 | (none) | A pledge question over a wide eyed pet, then a screen split diagonally into yes and no, then the adopted line with hearts. |
| 36 | 79.9 | There is only one | The battery scene again, and a full card asking for the cable. |

## Timings

Only what happens inside one shot belongs to the device; a shot's length is the edit. Shots may have been retimed in the edit, which cannot be ruled out.

| What | Measured | Shot |
|---|---|---|
| A card gets its next line | every 600 and 667 ms; every 500 and 567 ms | 04, 19 |
| Blinking text | a 600 ms cycle, half on; a 633 ms cycle, mostly on | 13, 23 |
| A second pet walks in | 1.0 s; first line at 1.67 s | 18 |
| Lines between two pets | 1.2, 0.67, 0.73, 0.6 s apart, one word each | 18 |
| From a caption to the prompt to blow | 2.5 s: caption 1.4 s, the cake rises 0.9 s | 21 |
| From that prompt to the success card | at most 3.9 s, across two cuts; the blowing shot is 2.6 s | 21 to 23 |
| The owner answers a question | about 1.0 to 1.3 s each, four questions | 11, 30 |
| The next screen after a press | about 0.3 to 0.65 s after the finger lands; the moment of contact is hard to see | 11, 30 |
| The fastest steps of the screen | 67 ms apart on a still camera, 67 to 100 ms elsewhere | 18, 06, 13 |

Against ours, on 2026-12-26: nothing argues for a change to `tuning.ts`. The reel is quicker in the scripts and the draw code: our visit lines are 1.3 to 2.0 s apart, what blinks on our screen (the low meter, the battery icon, the adoption cursor, the breath gusts) cycles in 0.9 to 1.0 s, our soup takes 4.4 s to its prompt, and our cards land whole.

Since 2026-12-27 two of these are taken: everything that blinks on our screen keeps one cycle of 600 ms, lit for 400 (`PULSE_MS` and `PULSE_ON_MS` in `tuning.ts`), and a card gets a line every 400 ms (`CARD_LINE_MS`). The soup followed the same day: 2.5 s from its caption to the prompt. The visit is as it was.

## What could not be read

- Sound and vibration: the track was not analysed.
- Anything longer than a shot (the longest is 5.5 s): how often the pet acts on its own, how fast needs run down, what a timeout does.
- Whether the eyes follow the finger. They look aside in shots 30 and 33.
- Shot 10 shows no finger, so what triggers the hair is unknown.
- The coloured tiles over shots 09, 21 and 24 are the reel's own wipe, not the device's.

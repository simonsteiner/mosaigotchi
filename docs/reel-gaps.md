# What the reel shows that we do not

An audit of the reel that started the genre (see the README's credit) against Mosaigotchi as it stands: what we already have, which concepts are worth bringing over, and a plan for them. Written on 2026-12-26 from a shot by shot reading of the reel: every shot of the device was cut out, straightened and stepped through frame by frame.

Mosaigotchi is a spiritual successor of that reel, and the reel is its reference: its kinds of activity, the premises of its gags, its ways of showing a thing, its layouts and its pacing. The name, the cast, the lines and the drawings are our own ([art-direction.md](art-direction.md) has more). What was read off the reel, shot by shot and with timings, is in [tools/reel/NOTES.md](../tools/reel/NOTES.md).

## What we already have

Most of what the reel shows has a counterpart of our own.

| The reel shows | Ours |
|---|---|
| A pet that states its mood | The idle mood line (`MOODS`), `OVERTHINK` |
| Feeding, with a hunger gauge | `FEED` from the menu, the fullness meter |
| A rub on the head | `PAT`, `PAT_END`, and `PAT_ASK` when it wants one |
| A question about the pet's own work, with a wrong answer that hurts | `JOKE_TELL`, `JOKE_ASK`, `JOKE_YES`, `JOKE_NO` |
| A declaration of love | `ADORE` |
| A present | `GIFT`: a rock, a sock, a key or a leaf, each with its own lines |
| A silly show of skill, a dance | `TRICK`: a flip, a spin or a roll, each with its own lines; `DANCE` |
| A bodily mishap | `HICCUP`, which the owner can cure |
| A second pet comes by | `VISIT`, one of four conversations |
| Shaking the device | `SHAKE`, `DIZZY` |
| Blowing at the microphone, with the picture turned mic side up | `SOUP_INTRO`, `SOUP_BLOW` (`flip` in the model), `SOUP_DONE`, `SOUP_FAIL` |
| The pet at a laptop | `DEPLOY`, and `SCROLL` on the phone |
| A flirt | `FLIRT` |
| Begging for the cable | `BATTERY_LOW`, `CHARGED`, `DEAD` |
| A menu | `MENU` |
| Breaking up, asked twice | `SPACE_ASK`, `SPACE_SURE`, `SPACE_STAY`, `LEAVING` |
| A second confirmation that cannot be double tapped | `SPACE_SURE` has STAY on the left, where `SPACE_ASK` has YES |
| A closer face when it asks again | `SPACE_SURE` asks with the face up close (`zoom`), wet eyed |
| A beat between an answer and what it causes | A reaction card: one word for `REACTION_MS` (700 ms) in front of `JOKE_NO`, `SPACE_STAY`, `LEAVING` and `HICCUP_CURED` |
| A card that builds | Every card gets a line each `CARD_LINE_MS` (400 ms): the joke, the take, the visit's and the goodbye's closing cards |
| Weather | It rains on `LEAVING`, across the whole screen, from the walk to the note; each drop ends in a splash on the floor |
| Symbols around a busy pet | Marks of our own (two braces, a semicolon, a hash, a tick) come and go beside the head while `DEPLOY` goes well |
| Text that pulses | A sub that asks for a touch (`pulse` on its beat) shows for 400 ms of every 600: `HICCUP`, `PAT_ASK`, `CHORE`, `STYLE` and the feed's two lines short of full |
| A new pet | `GONE`, `ADOPT`, `HELLO` |

The reel shows nothing like our creator, the wardrobe, the chore that wants praise, the owner's own takes, the welcome back after an absence, or the dead screen.

### Built from the plan

Step 1 of the plan below (script changes: devices 1, 2 and 8, and the variants) was built on 2026-12-27. The plan called it scripts only; it took a little more, and one thing it left open was decided:

- **The gift's prop comes from its variant row.** A beat's `prop` may be a slot of the row (`prop: "{V0}"`); `fireBeats` in `petFsm.ts` fills it and `propId` in `props.ts` turns the name into a prop. Three sprites were drawn for it (sock, key, leaf).
- **The reaction card's length is `REACTION_MS` in `tuning.ts`,** and the goodbye's walk in `draw/visit.ts` starts that much later, so the scene under the card is the one it was.
- **The close-up of `SPACE_SURE` is the sad face,** not the smug one the bust had: its wet eyes are drawn at close-up size (`BIG_WET`), and the line it speaks says it is very calm.
- **A card that answers a touch, and only that.** The four scenes that open on one each follow an answer or a tap of the owner's. A gag the pet starts on its own gets none.
- **The visit's lines stay as far apart as they were.** A new spoken line cuts the one before it (`say` in `hal/voice.ts`), so the pace of the reel's one word exchanges waits for the greeting of step 9, where the lines are retimed anyway.
- **`npm run shot` draws every variant** of the gift and the visit, a row of frames each.

Step 2 (cards that build and text that pulses: devices 3 and 4) was built on 2026-12-27, as planned but for these:

- **`CARD_LINE_MS` is 400.** The longest card a script has is four lines, whole after 1.2 s. `card.test.ts` lays out every card of every script, with the longest name and the longest take, and fails when one is not whole 800 ms before the next beat or the end of its scene. No script had to be retimed.
- **A reaction card is one line,** so it stands whole from its first frame. The boot card keeps its own drawing.
- **One pulse for everything that blinks:** `pulseOn` in `draw/hud.ts`, 600 ms a cycle and lit for the first 400 (`PULSE_MS`, `PULSE_ON_MS`). It runs on the view's clock, not the state's, so two things that blink never beat against each other. The breath gusts of the soup moved to it too, besides the three the plan names; they cycled in 1 s.
- **The reel blinks half on and mostly on;** two thirds is between the two, and a line that says what to do should be readable for most of a cycle.
- **Which subs pulse:** the ones that say what touch the pet waits for, in five states. A sub the pet only says (`I COUNTED`) stands still, and so does the choice, which has its own cursor. `pulse.test.ts` fails when a beat pulses in a state that takes no tap and no rub. The feed sets its sub in `modes.ts`, so it sets the pulse there.
- **The band stays up while its line is dark,** so the pet's feet do not show and hide with the words.
- **The dead screen keeps its slow blink** (300 ms of every 2 s): it is a screen asleep, not one that asks.

Step 3 (rain and floating symbols: devices 5 and 6) was built on 2026-12-27. What the plan left to count and to choose:

- **The pool of 48 carries the rain with room to spare.** A drop falls 96 pixels a second and is in the air for 0.8 s; one every 30 ms keeps about 27 particles in use. `particles.test.ts` fails above 40. A heavier rain would need a bigger pool or a slower drop.
- **The splash costs no particle:** the drop that lands turns into it for one frame (`stepParticles`).
- **The scene names the floor.** The view has `floor`, the row rain lands on: the ground row by default, and the row the suitcase stands on in the goodbye, where a tall pet's feet are under the screen's edge.
- **The rain leans left,** against the pet's walk, and starts behind the caption: no drop shows in the caption's band or over the speech bubble.
- **The rain stops at the note, at once.** The closing card sets `fx: "none"`, and rain ends with its effect (`emitFx`): at first the drops in the air still landed, on a card that has no floor. A floor line was tried on a sheet and left out: our floor is the screen's last rows, so a line there reads as an edge of the screen, and the splashes already say where the floor is.
- **The marks take turns at four places,** two on each side of the head, so no two overlap; at random they stacked into a scribble beside the laptop. A place keeps to the screen, since a pet that holds something stands off centre. The pool keeps a count (`turn`) for it.
- **The marks are five, drawn 5 x 7 at most and tinted** mint, green, sky or yellow. None is a digit or a comparison sign, which is what the reel floats.
- **The marks stop when the deploy goes red:** the second beat's sweat takes the effect over, as before.

Step 4 (the engine takes activities) was built on 2026-12-27 as steps 1 to 3 of [activities.md](activities.md), whose "Steps" says what was built narrower than designed: what a touch does is part of a script (`on`), the thing beside the head is a stage field (`extra`), and an activity is a folder and a row of one table that the menu, the gag pool, the lab and the sheets read. The soup is the first folder (`src/engine/activities/soup/`). Nothing the pet does changed.

## Concepts to bring

Having a counterpart is not the same as having the concept. Read by layer, the reel has more to give than its single scenes.

### Activity patterns

| Pattern | In the reel | Ours | Bring |
|---|---|---|---|
| Ask, do, verdict | The pet asks for an action, words report progress while it is done, a card grades the result | The soup passes or fails; a pat has no verdict | Yes, as the standard shape of an activity, with grades |
| Show where on the device | Arrows point at the microphone, and turn with the picture | The picture turns; nothing points at the mic, the port or the sensor | Yes: a hint for each deed |
| Looks need care | The pet's hair is wrong and a rub fixes it | Nothing about the look ever needs the owner | Yes, with our own cause: a shake leaves the hair a mess, a rub tidies it |
| Made for you, finish it | The pet makes a thing and the owner completes it with a sensor | The soup | Yes, as a family: more things made, each finished by another deed |
| Judge the pet's work | A question where honesty hurts | The joke | Yes, as a family: a tune it wrote (the tunes exist), a drawing |
| A status check on demand | A line that sums up how the pet is; one menu icon looks like a chart | The meters, which the idle screen shows only when they have news | Yes, small: one scene that says how it is in a sentence |
| The arc | Break up in three questions, a new pet, a pledge | Two questions, a new pet | The pledge, and the escalation |
| An occasion | A cake | Nothing knows how long the pet has lived here | Yes: milestones in days together |

The reel uses each sensor one way. The same patterns turned around give activities it does not have: hold the device still while the pet balances something, stay quiet while it sleeps. [activities.md](activities.md) plans both as deeds of the engine.

### Gag premises

| Premise | The reel's gag | Ours | Bring |
|---|---|---|---|
| The body betrays the pet's dignity | A cloud that grows behind it | `HICCUP` | The same premise drawn our way, and the family around it: a stomach that growls when fullness is low, a sneeze, a yawn |
| Love, unasked | A declaration | `ADORE` | Have |
| It names its own insecurity | A caption | `OVERTHINK`, the mood lines | Have |
| A grand gesture with a flaw | A present got the wrong way | `GIFT`, four finds, each with a flaw of its own | Have |
| A show of skill nobody asked for | A spin, a dance | `TRICK` (a flip, a spin or a roll), `DANCE` | Have |
| Two pets who cannot say it | One word each | `VISIT`, four conversations | Have; the greeting is device 7 |
| The pet has a job | At a laptop | `DEPLOY`, `SCROLL` | Have |
| Melodrama about the battery | Dying | `BATTERY_LOW` | Have |
| Guilt when you leave | A closer face each time | `SPACE_SURE`, with the face up close | Have |
| Vanity | The hair | `STYLE` | With "looks need care" above |
| A celebration | A cake | Nothing | With the milestones |

Every premise is taken. What makes each gag ours is the drawing and the line, not a different subject.

### The gift

The reel's first sentence is its concept: a pet version of a person, made for somebody. We have the half that builds it (the creator, and the owner's own lines for one gag). We lack the half that gives it:

- **More places for the maker's own words:** the pet's works for the joke, the friend's name on a visit, a favourite snack. Today only "has a take" reads `takes`.
- **A link that carries the pet:** its name, look and lines in the address, so the page opens on that pet for the person it was made for. The site is static, so the link is the whole delivery.

### Devices

Three ways of showing a thing that the reel has and we do not. The audit counted ten and the numbers are its own: 1 (a second confirmation that cannot be double tapped), 2 (a beat between an answer and what it causes), 3 (a card that builds), 4 (text that pulses), 5 (weather), 6 (symbols around a busy pet) and 8 (a closer face each time it asks) are built.

| # | Device | In the reel | Ours today | Size |
|---|---|---|---|---|
| 7 | Two pets touch | The guest and the pet reach out and meet, with a flash | They stand apart and hop while they talk | Small to medium |
| 9 | The eyes look aside | The pet glances to the side | Faces look ahead or down | Medium |
| 10 | What was done still shows | The hair stays as the rub left it | A pat changes the face and nothing else | Large |

### Layouts

Four screens the reel lays out differently. Each is worth a sheet before a decision, since each changes a screen we have.

| Layout | In the reel | Ours | Bring |
|---|---|---|---|
| A bare idle screen | The pet and nothing else | The mood line always; the four meters for `METERS_MS` (4 s) after the pet comes back from a scene, after the cable goes in or out or the lab moves a meter, and while a need or the battery is low (`metersShow` in `draw/hud.ts`) | Tried on 2026-12-27, the mood line kept. A scene is what raises a need, and a touch starts a scene, so "after a scene" covers "after a touch". The cable and the lab's sliders start no scene, so they count as news on a clock of their own (`newsMs`). Decay shows only once it has made a need low |
| The pet stays in the menu | Every item at once, around the pet, tapped directly | One item at a time, the pet gone | Try: six small icons around a pet that looks at the one under the cursor |
| A choice that fills the screen | Two halves, yes and no | Two buttons under a bust | For the decisions that matter: the pledge |
| Something circles the pet | A heart on a ring path | Hearts rise in a stream beside the head | Use it where it says more than the stream |

### Pacing

The reel was quicker than we are in four places ([NOTES.md](../tools/reel/NOTES.md) has the numbers). Three are taken: what blinks does so in 600 ms a cycle, a card builds a line at a time, a little quicker than the reel's (400 ms a line against 500 to 667), and the soup asks for breath 2.5 s after it is served, where it took 4.4: the caption stands alone for 1.3 s and the line that says why for 1.2 s. One is open; take the reel's pace where nothing of ours needs the time:

- **The visit:** lines 0.7 to 1.2 s apart where a line is one or two words. A spoken line still needs its time: the next one cuts it off (`say` in `hal/voice.ts`).

## Plan

Smallest first, and the engine before the activities that need it. Each step is one pull request and leaves the pet whole; each ends with `npm test`, `npm run typecheck` and a look at `npm run shot`. Steps 1 to 4 are built (see "Built from the plan" above); the steps that remain keep their numbers.

### 5. Ask, do, verdict (the soup first)

- **`fill` with grades** (step 4 of `activities.md`): the soup ends in one of three verdicts by how long the blowing took, each with its own line.
- **A hint for each deed:** a small arrow at the microphone's edge while the pet waits for breath, the plug at the port's edge while it begs, a hand where it wants a rub (that one exists). They turn with the picture.

### 6. Activities of our own

Each is a folder with its lines, its rules and its picture.

- **Tidy.** A shake leaves the hair a mess (device 10): the model gets a countdown, and `compose` in `draw/pet.ts` uses a mussed version of the look's hair, derived when the parts load, so no style is drawn twice. The pet asks to be tidied; a rub fills the gauge. Under headwear the hat sits a pixel aside instead. Draw two styles first and look at them at device size: a shifted row can read as a glitch.
- **Hold still.** The pet balances something; the deed is `still`. A shake ends it the way a shake would.
- **Quiet.** The pet finally sleeps; the deed is `quiet`, and noise wakes it.
- **How is it.** A menu item that answers in one sentence built from the needs, with the face to match.
- **The body family.** A growl below a fullness, a sneeze, a yawn: gags with one prompt each.

### 7. The arc and the calendar

- **A pledge:** a new state with a choice between `GONE` and `ADOPT`; no is the safe button. Decide first whether the very first launch asks it too.
- **Days together:** the model gets `ageMs`, counted while the page runs and raised by `awayMs` on return. A milestone gag reads it. The engine still takes no date.

### 8. The gift

- **More slots for the maker's words,** beside `takes`, each cleaned and capped like `cleanTakes`.
- **A link:** name, look and lines in the address, read once on first launch and then saved like any pet. The look already saves as a row of ids. Everything in it is text a stranger wrote: it goes through `cleanName`, `cleanLook` and the line cleaners, and is shown before it is adopted.

### 9. The visit and the eyes (devices 7 and 9)

- **A greeting of our own** between the arrival and the talking, in the poses the small figures already have, with a spark between them. The lines move up by the time it takes; the reel's pets answer each other about twice as fast as ours.
- **A glance** is the look's own eyes with the iris moved one pixel: a transform, not a drawing. `FaceId` gets `"left"` and `"right"`. All four eye shapes and the zoom have to take it.

### 10. Layouts and pace

- **The pace** is numbers in `tuning.ts`, the scripts and the draw code; it can go with any step that touches the scene.
- **The layouts** are drawn on a sheet first, one at a time: the bare idle screen (tried, see "Layouts"), then the menu with the pet in it. Each changes `caption.test.ts` or the menu's rules in `modes.ts`, so each is its own pull request.

## What the reel cannot tell us

- **Sound and vibration.** The track was not analysed; only the narration is known, from the subtitles.
- **Anything longer than a shot.** The longest is 5.5 s. How often the pet acts on its own, how fast needs fall and what a timeout does are not in it.
- **Whether a shot was retimed in the edit.** The timings in `tools/reel/NOTES.md` are what the reel shows, good to a frame.

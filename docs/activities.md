# Activities: an engine that takes more of them

A design for adding activities (a game, a care action, a gag with a touch in it) without editing the engine in ten places. Written on 2026-12-26, next to [reel-gaps.md](reel-gaps.md), whose plan adds several. Steps 1 to 3 of its plan are built (see "Steps"), with the soup as the first folder; step 6 is done as far as they go, and steps 4 and 5 are still a design.

## What an activity cost before the steps

The soup is four states. Before step 1 it was spread over twelve files:

| File | What went in |
|---|---|
| `types.ts` | Four ids in `PetState`, `heat` in `PetModel` |
| `dialogue.ts` | Four scripts, `SOUP_LINES`, a `MENU` entry |
| `tuning.ts` | `MIC_BLOW`, `SOUP_COOL_MS`, `SOUP_TIMEOUT_MS`, a weight in `GAGS` |
| `modes.ts` | `soup()`, a case in `update` |
| `petFsm.ts` | A case in `enter` (`heat`, `flip`), a line in `NO_SHAKE` |
| `accepts.ts` | The `blow` rule |
| `draw/scene.ts` | A case in the switch |
| `draw/play.ts` | `drawSoup` and its helpers |
| `draw/extras.ts` | A case in the switch, for the marks over a shocked face |
| `scripts/shot.ts` | `HOLD_MS`, `TWO_ROWS`, the blowing that the sheet needs |
| `components/LabDrawer.astro` | A button |
| `accepts.test.ts` | Holds the blow rule to the engine |

Each of those files held a switch or a list over states. What one activity is could not be read in one place, and a forgotten list showed only when a test happened to cover it. The steps below take them away one at a time.

## The idea

The repo already solves this once. A look is a row of option ids, `LOOK_FIELDS` is the one table, and the creator form, `cleanLook`, `randomLook` and the save format are generated from it. Activities get the same treatment: one table, `ACTIVITIES`, and everything that lists states today reads it.

Three parts, each usable without the next.

### 1. A script says what a touch does

Half of `modes.ts` is "in this state, this input goes to that state": a tap cures the hiccups, a tap praises the chore, a rub answers the wish for pats, a tap picks the next outfit. That is data, and `Script` already holds the rest of a state's rules (`ms`, `next`, `choice`).

```ts
export type Deed =
  "tap" | "swipe" | "rub" | "blow" | "shake" | "still" | "quiet";

export interface Script {
  // as today: beats, ms, next, choice, variants
  /** Where a deed leads: { tap: PetState.HiccupCured }. */
  readonly on?: Partial<Record<Deed, PetStateId>>;
  /** A deed that fills a gauge; ms and next stay the way out for nobody. */
  readonly fill?: Fill;
}

export interface Fill {
  readonly by: Deed;
  /** Time of doing it that fills the gauge, and time it takes to drain. */
  readonly fullMs: number;
  readonly drainMs: number;
  /** Where a full gauge leads: the first row whose time was not passed. */
  readonly grades: readonly { readonly underMs: number; readonly go: PetStateId }[];
}
```

- **One function, `doing(m, deed, inputs, env)`,** says whether the owner does a deed in this tick: a tap event, a mic level over `MIC_BLOW`, a shake that has lasted, a device that lies still. `on`, `fill`, `acceptsOf` and the page's resting controls all ask it.
- **`acceptsOf` is derived:** a state takes the deeds its script names. The table in `accepts.ts` shrinks to the states with rules of their own, and `accepts.test.ts` keeps holding it to the engine.
- **`fill` is the soup's loop made general:** a gauge in the model, filled by a deed, drained without it, with a verdict by how long it took. That gives graded endings (see gap "ask, do, verdict" in `reel-gaps.md`) and makes "hold still" and "be quiet" a matter of two new deeds.
- **`still` and `quiet` are new deeds,** the inverse of `shake` and `blow`: the motion sensor reads no shake, the microphone stays under a level. No new hardware.

With this, `HICCUP`, `CHORE`, `PAT_ASK` and `STYLE` have no input rule of their own (the hiccup keeps its tick and its drawing, the style scene its `enter` and its drawing), and a new state needs two things instead of three: its id and its script.

### 2. An activity is one folder

What data cannot say is code, and it lives with the activity.

```ts
export interface Activity {
  /** The state it starts in; its other states are reached from there. */
  readonly entry: PetStateId;
  readonly scripts: Partial<Record<PetStateId, Script>>;
  /** How likely the pet starts it on its own; left out, it never does. */
  readonly gag?: (m: PetModel) => number;
  /** Its item in the device's menu. */
  readonly menu?: { readonly label: string; readonly icon: Exclude<PropId, "none"> };
  /** Its button in the lab. */
  readonly lab?: string;
  /** The captions its tick writes itself; named here, they are checked for fit. */
  readonly captions?: readonly string[];
  /** Its states that a shake does not interrupt. */
  readonly calm?: readonly PetStateId[];
  /** Set up when one of its states is entered. */
  readonly enter?: (m: PetModel, out: Effect[]) => void;
  /** Once per tick; names the state to move to, if any. */
  readonly tick?: (m: PetModel, dtMs: number, env: SensorFrame, out: Effect[]) => PetStateId | undefined;
  /** The states with a picture of their own; drawStage draws the rest. */
  readonly draw?: Partial<Record<PetStateId, Draw>>;
  /** Per state: what an owner playing it does at a moment, and how long and in how many rows a sheet shows it. */
  readonly demo?: Partial<Record<PetStateId, Demo>>;
}
```

```text
src/engine/activities/
  activity.ts     the Activity type, doing(), the fill loop
  index.ts        ACTIVITIES, the lookups by state, MENU and GAGS
  scripts.ts      every folder's scripts, for SCRIPTS
  soup/
    lines.ts      the scripts: the writing, under the art licence
    rules.ts      the Activity: numbers, enter, tick
    draw.ts       drawSoup
  feed/  pat/  shake/  visit/  space/  joke/ ...
  gags.ts         the gags that are a script and nothing else
```

- **Its numbers live in its `rules.ts`.** `tuning.ts` keeps what belongs to the pet as a whole: the tick, decay, battery, the gag pause, the timeouts.
- **Its memory is a scratch area:** `m.scratch`, four numbers, zeroed by `enter` before the activity's own `enter` sets what it needs. The soup calls slot 0 its heat; the feed keeps its three snacks and its timer there and marks a free snack slot with -1. `heat`, `snacks`, `timer` and `visitor` leave `PetModel`, so a new activity does not change the model or the save format. On the device it is `float scratch[4]`: the heat and a snack's row are fractions.
- **`PetState` stays one list in `types.ts`.** The firmware wants one enum, `SCRIPTS` wants a total record, and one line per state is cheap. This is the one edit outside the folder.
- **`ACTIVITIES` is a table of plain structs with function pointers,** which is what it becomes in C. Nothing of it is in the model: no closure is saved.
- **A folder never reaches back to the table.** The table is built when `index.ts` loads, from folders that have loaded, so no file of a folder imports `index.ts`, or `petFsm.ts`, `modes.ts` or `accepts.ts`, which do. That is why a `tick` names the next state instead of calling `enter`, and why the scripts are listed a second time, in `scripts.ts`: `SCRIPTS` has to be whole before any rule loads, and a rule needs `model.ts`, which reads it. `index.test.ts` loads every file of the folder first, each in a process of its own, and checks that both lists agree.

### 3. Everything else reads the table

| Before the steps | With all of them |
|---|---|
| `SCRIPTS` spelled out in `dialogue.ts` | Merged from every activity's `scripts` |
| `GAGS` in `tuning.ts` | Every activity with a `gag` |
| `MENU` in `dialogue.ts` | Every activity with a `menu` |
| The switch in `draw/scene.ts` | The activity's `draw`, or `drawStage` |
| The cases in `enter` and `update` | The activity's `enter` and `tick` |
| `NO_SHAKE` | The core's own states plus every `calm` (`NO_DECAY` is nobody home: the core's) |
| The scene buttons in `LabDrawer.astro` | Every activity with a `lab` |
| `HOLD_MS`, `TWO_ROWS`, `MARKS` and the inputs in `scripts/shot.ts` | Every activity's `demo` |
| The switch over states in `draw/extras.ts` | A stage field: a beat says `extra: "bubble"` |

The core keeps what is not an activity: boot, adoption, idle, the menu's own screen, the needs, the battery and the dead screen.

## Tests

The interface is what the tests cross. Four generic tests replace a list of special cases, and a new activity is covered the day it is registered:

- **Every activity ends.** Its `demo` is stepped through the real engine at `TICK_MS`; the pet is idle again within a set time.
- **Every state is reached** from some entry, by a script's `next`, `on`, `choice` or `fill`.
- **`acceptsOf` matches the engine** in every state, as `accepts.test.ts` checks now.
- **Every line fits,** as `dialogue.test.ts` checks now, over the merged scripts.

## Steps

Each step replaces what it supersedes; nothing is layered on top of the old switches. The tests pass after each.

1. **`on` in `Script`, `doing()`, derived `acceptsOf`.** The input rules of `HICCUP`, `CHORE`, `PAT_ASK`, `STYLE`, `BOOP` and `PAT_END` move to data. No behaviour changes. Built, narrower than drawn above in three places: `on` takes the three touches only (a breath or a shake that leads on comes with `fill`, its first user), `Deed` has no `still` and `quiet` yet (they come with the first activity that asks for one), and only the soup (for the breath) and the state machine (for the shake) ask `doing()`: `onInput` and `acceptsOf` read `on` from the script, and the touch branch of `doing()` waits for `fill`. `doing()` is in `activities/activity.ts`. `activities/activity.test.ts` holds every `on` to the engine.
2. **`extra` as a stage field.** The switch over states in `draw/extras.ts` goes. Built: a beat says `extra: "bubble"`, and `"none"` takes it away again, which is how the return's cloud ends with the sulk and the wink's sparkle after 600 ms. Only the hiccup's hop still goes by the state there: it moves the pet, and leaves with the gags.
3. **The `Activity` type and the table,** with the soup as the first folder. `scratch` replaces `heat`. The lab, the menu, the gag pool and the sheets read the table. Built. Until step 5 has moved the rest, the core keeps its own lists (`CORE_MENU`, `CORE_GAGS`, the lab's in `app/labScenes.ts`, the sheets' in `scripts/shot.ts`), and `placed` in `index.ts` puts the activities' items in: an entry state in a core list marks the place of that activity's item, and an activity no list names goes last. So the soup is third in the menu as before, and a seed picks the same gags. Still outside the soup's folder: its four ids, its two lines in `index.ts` and `scripts.ts`, the three places it keeps in those lists, `blow` in `accepts.ts` (until `fill`), and the two numbers its picture remembers between frames (`View`).
4. **`fill`,** with the soup as its first user. A second user (see the new activities in `reel-gaps.md`) is what proves the shape, so this step and that activity go together. A `fill` by a shake needs a count of its own: `m.shakeMs` runs only in a state that takes a shake, and a state that is not to be interrupted takes none, so `doing(m, "shake")` is never true there.
5. **The rest move over** one at a time: feed, pat, shake, the visit, space and leaving, the joke, the gags.
6. **The agent rules** get the new rule for adding an activity, and the rule about where lines live names every `lines.ts`. Both are in: [src/engine/AGENTS.md](../src/engine/AGENTS.md) and [AGENTS.md](../AGENTS.md). Once step 5 has moved the rest, the second one drops `dialogue.ts` and `gags.ts`.

## Decisions

The maintainer took the plan's side of all three on 2026-12-27.

- **Lines beside the code: a `lines.ts` per folder.** `LICENSE-ART.md` already says that in a file with both, the text is under the art licence. A `lines.ts` per folder keeps the two kinds of content in separate files anyway. The alternative keeps every line in `dialogue.ts` and `gags.ts`: one place to read the comedy, but an activity is then in two places, and `dialogue.ts` is at 13,000 of its 20,000 bytes.
- **Scratch numbers, not named fields,** with a named constant per slot. Scratch keeps the model and the save format still while activities come and go. Named fields read better in a debugger; the constant gives the slot its name back.
- **Steps 1 to 3, then the first new activity.** Steps 1 to 3 are enough to add one in a folder. Steps 4 and 5 can follow as activities need them.

# The page's scripts

Rules for `src/ui/`, `src/components/` and `src/app/`. The layout is in `src/styles/AGENTS.md`, how a held button counts in `src/hal/AGENTS.md`.

- **A control that would do nothing right now rests:** `aria-disabled="true"`, never `disabled`, so the focus stays where it is while scenes come and go (`rest` and `resting` in `dom.ts`). `src/app/controls.ts` works out what rests, from the engine's `acceptsOf`, and the page reads `accepts` and `sceneBlock` off the snapshot. Only two rules are the page's own: the port rests while nobody is home (`main.ts`), and a sensor button rests while it asks and once it is on (`lab.ts`, below).
- **A handler that acts on its own returns early while its control rests** (the port, Look and voice, the lab's sensor buttons). A hand's press still goes to the engine, which swallows it, and a scene's to `canTrigger`.
- **A sensor button rests while the browser asks.** It comes back as soon as the answer is no, and an ask that throws counts as one (`answer` in `ask.ts`). After a yes it stays resting and says that the sensor is on.
- **An option that changes nothing on the look is marked, not removed.** `idleOptions` in `lookForm.ts` finds them by drawing; the option, the field and the fold each say it.
- **The voice controls sit in the creator's form but are not part of the look** (`voiceForm.ts`): a change there plays a line and never redraws the pet. They have no idle marks, since no option of a voice shows on the screen.
- **Scripts set attributes on `body` and never an element's `display`:** `data-adopted`, `data-lab` and `data-creator` pick the panel, and CSS does the rest.
- **A dead screen gets a line that says what wakes it** (`DEAD_LINE` in `src/app/caption.ts`). The markup holds three copies and CSS shows at most one, so a screen reader finds it once. No copy may move the layout when the battery runs out; `labFoot.ts` scrolls only the control in use clear of the lab's copy.

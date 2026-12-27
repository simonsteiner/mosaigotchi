# The browser's hardware layer

Rules for `src/hal/`, which stands in for the device's screen, touch panel, sensors, speaker and storage.

- **A click is a press of a few milliseconds.** A held stand-in (Pat, Shake, Blow, the P, S and B keys) goes through `holds.ts`, which makes the shortest press count: one rub at once, and a shake kept on for as long as the engine needs to believe it. A click with no pointer and no key (assistive technology) counts as such a press (`buttonPress.ts`).
- **A press that begins where the pet takes none gets no minimum** (`askTakes`), so a click at a resting Shake does not last into the next scene.
- **The keys work wherever the focus is, except where a letter types** (`typesText`). A key is let go by its physical key (`createKeyHolds`).
- **Asking for a sensor never rejects.** `enable` in `mic.ts` and `motion.ts` answers false when it fails, and closes what it opened.
- **The device sizes itself and never measures the result back.** `snapDevice` in `display.ts` reads the wished width (`.device-slot`) and the bezel's share (`--bezel` in `src/styles/device.css`) and writes `--device-w`, so a screen pixel is a whole number of device pixels. A second run with nothing changed must write nothing, or the ResizeObserver loops.
- **A new art module of the engine is listed in `artIndex.ts`,** or it is missing from the exported `sprites.h`.
- **Only our own engine speaks** (`speech.ts`, `speechWorker.ts`), never `speechSynthesis`. It is fetched after the first touch, when it will be heard, and until it is ready, or where it does not run, `voice.ts` babbles. A new failure must end in babble, never in silence or an error on the page.
- **A line fits its scene.** `say` carries the `room` the engine worked out, and the worker measures the line and speaks it faster when it would run over (`fitSpeed` in `src/engine/voices.ts`).

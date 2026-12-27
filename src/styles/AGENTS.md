# The page's styles

Rules for `src/styles/`. The page's look is in `docs/art-direction.md` ("The page"); the tokens are at the top of `global.css`.

- **CSS picks the panel beside the device** from `data-adopted`, `data-lab` and `data-creator` on `body`; the list is at the end of `bench.css`.
- **`bench.css` holds the one query for "beside the device".** What it does not match is stacked, and nothing needs a query for that. A low window that is wide enough (a phone on its side) counts as beside.
- **Queries meet at whole pixels.** `bench.css` and `device.css` share the query for the sticky, compact device; change it in both.
- **What depends on room asks its own box, not the window:** the hands strip is a size container.
- **What has to fit the window takes `--chrome-h` off `100dvh`** (`global.css`): the header, the bench's padding and the credit. A window too low for the credit takes `--top-h` off instead. A new line in the header changes both numbers, one in the footer only the first. From 96rem of width the whole credit shares one row with about 50 px to spare, so measure at 1536 px after changing its words.
- **Read the comments in `bench.css` before touching the dead line's copies.** The heights at which each copy shows, and why, are only there; check in both Firefox and Chromium, which scroll a focused text field differently.
- **A control's edge has 3:1 against what is around it:** `--control-line` on a panel, `--paper-faint` on the mat. A resting control gives up its fill and keeps its edge.
- **Look at a phone layout with touch emulated.** The `(pointer: coarse)` rules (chip and button sizes, the hint without keys) do not apply in a narrow desktop window.

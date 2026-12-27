# Setup

The [README](../README.md) has the quickstart. This page has what it leaves out.

## Tools

| Tool | Needed for |
|---|---|
| Node 24 or newer | Everything. The tests run TypeScript by stripping its types. |
| Python 3 | Two checks of the pre-commit hook. |
| `ffmpeg` | `npm run shot` writes PNGs with it, and `.ppm` files without it. |
| `ffmpeg` and `uv` | The reel tools only: [tools/reel/README.md](../tools/reel/README.md). |

There are no environment variables and no secrets to set up for local work.

Claude Code reads the rules in `AGENTS.md` from version 2.1.277 on, and only while there is no `CLAUDE.md` or `CLAUDE.local.md` in the repo or a folder above it. If you add one of your own, start it with the line `@AGENTS.md`.

## Look at the built site

`npm run dev` serves the page from source. To see it as Cloudflare Pages serves it, with the headers from `public/_headers`:

```bash
npm run build
npm run preview
```

## Git hooks

`npm install` sets up [lefthook](https://github.com/evilmartians/lefthook) from `lefthook.yml`.

- **On commit,** over the staged files: prettier and rumdl fix what they can. Then come a budget of 5,000 tokens per file, a check for em and en dashes, oxlint, and the tests.
- **On push:** `npm run typecheck`.

The budget and the dash check are scripts lefthook fetches from the repository named under `remotes` in `lefthook.yml`. CI runs the other checks over the whole tree, but not these two.

Skip the hooks once, in an emergency, with `LEFTHOOK=0 git commit ...`.

# Deployment

The site is static and lives on Cloudflare Pages, project `mosaigotchi`, at <https://mosaigotchi.pages.dev>. It has no Functions, no bindings and no database.

## How a change goes live

1. A commit lands on `main` and `.github/workflows/ci.yml` checks it.
2. When `ci` has passed and the commit is still the head of `main`, `.github/workflows/deploy.yml` builds that commit and deploys it with Wrangler. An older commit is skipped.

The same workflow can be started by hand on `main`; it refuses a commit `ci` has not passed on. `npm run deploy` builds and deploys whatever is in the working tree, with no such check.

Always deploy with `wrangler pages deploy`. `wrangler deploy` and the `cf` commands that build or deploy turn the project into a Worker.

## Settings

In the GitHub repository:

| Name | Kind | What it is |
|---|---|---|
| `DEPLOY` | Variable | `on` lets the workflow deploy; anything else skips it. It is on. |
| `CLOUDFLARE_API_TOKEN` | Secret | A token with the permission Account: Cloudflare Pages edit. |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | The Cloudflare account. |

## A new Pages project

Needed only once, or for a copy of this project under another name:

```bash
npx wrangler pages project create mosaigotchi --production-branch main --force
```

For a copy, change the name here and in `wrangler.jsonc`, in the `deploy` script of `package.json` and in `.github/workflows/deploy.yml`, and the address in `deploy.yml`, `src/pages/index.astro` and the README.

## No `_redirects`

There is no `public/_redirects`: the site is one page, so it needs no single page app fallback, and Pages rejects the usual `/* /index.html 200` rule as an infinite loop.

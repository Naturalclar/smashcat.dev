# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

smashcat.dev — a streaming-activity landing page (profile, links to stream platforms, fan art). Vite + React 19 + TypeScript, served from a single Cloudflare Worker that also reverse-proxies a few prefixes to where those tools are actually deployed.

## Commands

```sh
pnpm install
pnpm dev          # Vite dev server only — Worker routing/proxy does NOT apply
pnpm worker:dev   # pnpm build && wrangler dev — the only way to exercise the proxy
pnpm build        # tsc -b && vite build → dist/
pnpm lint         # oxlint
pnpm run ogp      # ogp/template.html を Playwright で撮る → public/images/ogp.png
pnpm run deploy   # pnpm build && wrangler deploy — `run` is required, see below
```

Worker routing regression tests run with `node --experimental-strip-types --test tests/*.test.mjs`. `pnpm build` (which runs `tsc -b` across all three project references) plus `pnpm lint` is the full verification loop — that is exactly what `.github/workflows/ci.yml` runs on pull requests. Pushing to `main` additionally runs that workflow's `deploy` job (gated on `verify` passing), so a merge ships to production.

`pnpm run deploy` must keep its `run`: bare `pnpm deploy` resolves to pnpm's built-in workspace-deploy command, which shadows the script and fails with `ERR_PNPM_CANNOT_DEPLOY` since this repo is not a workspace.

Anything touching `worker/index.ts` or a proxied prefix (`/medley-generator/`, `/prism-river/`, `/bass-tabs/`, `/avvy-deco`) must be verified with `pnpm worker:dev`, not `pnpm dev` — Vite alone never runs the Worker.

## Architecture

**One Worker, two responsibilities** (`worker/index.ts`). A prefix listed in `PROXY_TARGETS` is proxied to an external deploy; everything else falls through to `env.ASSETS.fetch` (the Vite build in `dist/`, bound in `wrangler.jsonc`). A single deploy target was chosen over a separate Pages project + Worker.

| Prefix | Upstream | `normalizeTrailingSlash` | `dropLocation` |
|---|---|---|---|
| `/medley-generator` | GitHub Pages (`naturalclar.github.io`) | `true` | `true` |
| `/prism-river` | GitHub Pages (`naturalclar.github.io`) | `true` | `true` |
| `/bass-tabs` | GitHub Pages (`naturalclar.github.io`) | `true` | `true` |
| `/slime-puzzle-game` | GitHub Pages (`naturalclar.dev`) | `true` | `true` |
| `/cat-puzzle-game` | GitHub Pages (`naturalclar.dev`) | `true` | `true` |
| `/avvy-deco` | Vercel / Next (`avvy-deco.vercel.app`) | `false` | `false` |

The proxy is deliberate, not a redirect — the browser URL stays `smashcat.dev` so search results attribute the tool to this domain. The non-obvious constraints:

- `Host` (and `cf-connecting-ip`/`cf-ray`) must be stripped and the upstream URL rebuilt. Both GitHub Pages and Vercel pick the site from the `Host` header; forwarding `Host: smashcat.dev` yields a 404.
- Each prefix must stay in sync with the path the upstream is built with — medley-generator's Vite `base`, avvy-deco's Next `basePath`. Built asset paths (`/medley-generator/assets/...`, `/avvy-deco/_next/...`) resolve only if both sides agree. This site's own `base` stays at the default `/`.
- **The two flags are per-upstream and opposite here — don't unify them.** Vite builds resolve assets relatively, so `/prefix` has to be normalized to `/prefix/`; Next emits basePath-absolute URLs and issues its own 308 in the opposite direction, so normalizing there makes the two redirects fight. Dropping `Location` keeps the browser from following the upstream out of `smashcat.dev`, but dropping Next's own basePath 308 leaves a redirect with nowhere to go. Where `Location` is kept, an absolute upstream URL is rewritten back to this host.

**`SHARE_REDIRECTS` runs before the proxy, and has to.** A short share path is
matched exactly and answered with a 302 to the same path carrying UTM
parameters — `/avvy-deco/s` → `/avvy-deco?utm_source=share&…`
([avvy-deco#327](https://github.com/Naturalclar/avvy-deco/issues/327)), so the
share sheet posts a short URL instead of a long tagged one. Three details are
each silent if dropped: it is matched **exactly** (a prefix match would swallow
a future real path like `/avvy-deco/settings`), it is a **302** (the UTM values
may change, and a 308 would sit in browser caches out of reach), and the
original query is **not** carried over (the destination has its own). It cannot
live in `PROXY_TARGETS`: `/avvy-deco/s` matches the `/avvy-deco` prefix first
and would reach the upstream Next app as a 404.

**Content lives in `src/data/profile.ts`.** Site copy, links, fan art entries, and tool listings are all exported from there; `src/components/` renders them and should not need editing for content changes. `index.html` duplicates the name/description in `<title>` and OG tags — keep the two in sync.

`profile.ts` and `index.html` still carry `TODO` placeholders (stream name, bio, platform URLs). They must be replaced before the site goes public.

## Conventions

- Relative imports carry explicit `.ts`/`.tsx` extensions (`allowImportingTsExtensions` is on).
- Plain CSS in `src/index.css` with CSS custom properties; light/dark via `prefers-color-scheme` guarded by `:root:not([data-theme='light'])`. No CSS-in-JS or modules.
- Code comments, JSDoc, and user-facing copy are written in Japanese.
- TypeScript is split into three project references — `tsconfig.app.json` (`src`, DOM libs), `tsconfig.worker.json` (`worker`, `@cloudflare/workers-types`, no DOM), `tsconfig.node.json` (`vite.config.ts`). Worker code has no DOM types available.
- `public/` assets ship unoptimized; compress images before adding them. `public/images/avatar.jpg` (square, 400px) doubles as the favicon; `public/images/apple-touch-icon.png` is the same picture at 180px. Both are placeholders until the logo arrives.
- The palette is purple, matched to medley-generator's (まきゃりく) OGP. `--bg` appears in three places that must agree: `src/index.css`, the two `theme-color` metas in `index.html` (light/dark), and `ogp/template.html`.
- A tool card's `image` in `profile.ts` points at the OGP image the tool itself serves (`/medley-generator/ogp.png`), reached through the Worker proxy — so it 404s under `pnpm dev` and only shows under `pnpm worker:dev`. A tool without `image` renders its name on a tinted panel instead.
- `public/images/ogp.png` is generated, not hand-made — `pnpm run ogp` screenshots `ogp/template.html` at 1200×630 and writes it. The template pulls `name`/`tagline` out of `profile.ts` by regex rather than duplicating them, so it fails loudly if those `export const` lines change shape. The illustration comes from `ogp/art.png` (a 400px square, scaled to 600px and anchored to the bottom edge because the figure is cropped at the shoulders); without it the right panel renders a placeholder. The panel is painted in the art's own background pink so the picture reads as extended rather than boxed. Text is set in Zen Maru Gothic loaded from `node_modules/@fontsource`, so output no longer depends on the host's fonts — but `pnpm install` must have run first. A `/` in `name` splits it into two lines; `tagline` breaks after each `。`.
- Fan art requires `artist` and `artistUrl` by type — entries are only added with the artist's permission.

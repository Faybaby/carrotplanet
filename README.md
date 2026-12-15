# Carrot Planet Guide (mixed site)

Unofficial Steam companion for **Carrot Planet** (App ID 5520870) built with the reusable steam-guide static generator and prompt 05 (2026-12-09 fully replaced edition).

## Profile

- `profiles/carrot-planet-mixed/` — 15 Markdown articles, including the interactive checklist and ledger at `/tools/upgrade-machine-unlock-checklist/`
- Domain in config: `carrotplanetguide.com` (this build does not deploy)

## Build

```bash
npm ci
npm run build:carrot
# or
node scripts/use-profile.mjs carrot-planet-mixed && npm run build
```

Output: `dist/`. Preview: `npx serve dist`.

## Content

Put new Markdown files in `content/` and rebuild. Tool/ledger numbers live in `profiles/carrot-planet-mixed/data.json`.

## Search regression checks

See [SEO and GEO checks](seo/README.md) for offline validation, two-build comparisons, and private Search Console analysis. Publish only `dist/`.

# Carrot Planet Guide (mixed site)

Unofficial Steam companion for **Carrot Planet** (App ID 5520870) built with the reusable steam-guide static generator and prompt 05 (2026-12-09 fully replaced edition).

## Profile

- `profiles/carrot-planet-mixed/` — mixed homepage checklist + ledger + 15 Markdown guides
- Domain in config: `carrotplanetguide.com` (confirmed by upstream text; not purchased or deployed by this build)

## Build

```bash
npm install
npm run build:carrot
# or
node scripts/use-profile.mjs carrot-planet-mixed && npm run build
```

Output: `dist/`. Preview: `npx serve dist`.

## Content

Put new Markdown files in `content/` and rebuild. Tool/ledger numbers live in `profiles/carrot-planet-mixed/data.json`.

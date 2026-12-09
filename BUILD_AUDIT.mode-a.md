# Build audit — PASS

Hand this file to the person uploading `dist/`. **PASS** means this build's pages, JSON-LD, internal links, titles, and category rules were checked together.

- **Built:** 2026-12-09T14:36:27.023Z
- **Site:** Nebula Haulers Guide
- **Domain:** nebula-haulers-guide.example
- **Domain purchase:** example — Fictional demo hostname. Not a registered production domain.
- **Mode:** content
- **Route tag:** [pure writing / 纯撰写攻略站]
- **showTodoPlaceholders:** true

## Pass / fail

| Check | Result |
| --- | --- |
| Overall | PASS |
| Mode | content / [pure writing / 纯撰写攻略站] |
| JSON-LD parse | PASS |
| Article schema match | 3 / 3 passed |
| CTR titles | PASS |
| Homepage ledger rows | 0 shown (limit 10) — PASS |
| Internal links | PASS (175 root-relative links in 13 HTML files, 0 broken) |
| Category pages | PASS (0 blank) |
| IMAGE_TODO markers | 2 listed |
| Guide word count | n/a (content mode) |

## Markdown articles

Parsed from `content/*.md`. Content mode publishes every non-draft row.

| Path | Slug | Title | Category |
| --- | --- | --- | --- |
| content/nebula-haulers-beginner-guide.md | nebula-haulers-beginner-guide | Nebula Haulers Beginner Guide | beginner |
| content/nebula-haulers-best-settings.md | nebula-haulers-best-settings | Nebula Haulers Best Settings for Higher FPS | settings |
| content/nebula-haulers-money-guide.md | nebula-haulers-money-guide | How to Make Money in Nebula Haulers | economy |



## JSON-LD injected per article

Types below are read from the built guide HTML. `HowTo` is expected only when the markdown has `### Step N:` sections. `FAQPage` is expected only when the markdown has `## Frequently Asked Questions`. `Article` and `BreadcrumbList` are expected on every published guide.

| Slug | Detected in markdown | Injected schema types | Result |
| --- | --- | --- | --- |
| nebula-haulers-beginner-guide | Step sections, FAQ section | Article, BreadcrumbList, HowTo, FAQPage | PASS |
| nebula-haulers-best-settings | none | Article, BreadcrumbList | PASS |
| nebula-haulers-money-guide | none | Article, BreadcrumbList | PASS |

## JSON-LD on built pages

Types are parsed from each HTML file. A page fails this table only when its JSON-LD does not parse.

| File | Injected schema types | Result |
| --- | --- | --- |
| about/index.html | WebPage, BreadcrumbList | PASS |
| category/beginner/index.html | WebPage, BreadcrumbList | PASS |
| category/economy/index.html | WebPage, BreadcrumbList | PASS |
| category/settings/index.html | WebPage, BreadcrumbList | PASS |
| contact/index.html | WebPage, BreadcrumbList | PASS |
| guides/nebula-haulers-beginner-guide/index.html | Article, BreadcrumbList, HowTo, FAQPage | PASS |
| guides/nebula-haulers-best-settings/index.html | Article, BreadcrumbList | PASS |
| guides/nebula-haulers-money-guide/index.html | Article, BreadcrumbList | PASS |
| index.html | WebSite, Organization | PASS |
| privacy/index.html | WebPage, BreadcrumbList | PASS |
| search/index.html | WebPage, BreadcrumbList | PASS |
| terms/index.html | WebPage, BreadcrumbList | PASS |

## CTR titles

Homepage and article titles must not be only Wiki or Database, and must include 2026 or an action/tool word (compare, calculator, best, guide, settings, and similar).

| File | Title | Result | Why |
| --- | --- | --- | --- |
| index.html | Nebula Haulers Guide 2026 | PASS | includes 2026 |
| guides/nebula-haulers-beginner-guide/index.html | Nebula Haulers Beginner Guide (2026) | PASS | includes 2026 |
| guides/nebula-haulers-best-settings/index.html | Nebula Haulers Best FPS Settings 2026 | PASS | includes 2026 |
| guides/nebula-haulers-money-guide/index.html | Nebula Haulers Money Guide (2026) | PASS | includes 2026 |

## Homepage rows

Ledger rows marked `data-ledger-row` on the homepage: **0**. More than 10 is a fail. Content mode has no ledger.



## IMAGE_TODO

2 marker(s) in `content/`. With `showTodoPlaceholders: true`, markers are rendered as tip boxes.

| File | Timestamp | Snippet |
| --- | --- | --- |
| content/nebula-haulers-beginner-guide.md | 01:23 | YouTube timestamp 01:23 - Bracket Mk I scanner selected on the Port Vesper fitting wall, cargo mass readout visible at the right edge |
| content/nebula-haulers-best-settings.md | 04:16 | YouTube timestamp 04:16 - Graphics menu with Volumetric Nebula highlighted and the frame-time counter in the corner of the Port Vesper hangar |

## Internal links

Scanned `href` and `src` values that start with `/` in `dist/**/*.html`. External URLs are not treated as site links.

- HTML files: 13
- Root-relative links checked: 175
- Broken: 0

No broken root-relative links.

## Category pages

A category with articles must have a page that links to `/guides/`. A category with no articles must not have a page.

| Category | Articles | Page | Blank | Result |
| --- | --- | --- | --- | --- |
| beginner | 1 | built | no | PASS |
| settings | 1 | built | no | PASS |
| economy | 1 | built | no | PASS |

## Problems

None.

# Phase 3 — Content

Later chunks append their sections below.

## Shared data + posts (chunk 2)

Scope: plan.md chunk 2 — the nine `src/data/*.json` files configuration.md's contract
assigns to chunk 2, with the existing singletons and components reading them; posts
collection check. No services/industries/pages content, routes, `astro.config.mjs`,
`vercel.json` or `cloudcannon.config.yml` changed.

### Files

| File | What |
| --- | --- |
| `src/data/site.json` | `SITE` minus `url`, keys exactly as the contract |
| `src/data/navigation.json` | Nav labels, overview labels, group labels, CTA copy, company links |
| `src/data/footer.json` | Column headings, company links, authority statement, legal links |
| `src/data/layouts.json` | Service-page fixed headings, facility spec-strip facts, the three closers; industry-page eyebrow, headings, closer |
| `src/data/process.json` | The three How it works steps |
| `src/data/testimonials.json` | The three quotes, ids `waite`, `villalobos`, `cabello` |
| `src/data/photos.json` | 24 photo entries (`id, name, src, alt, credit, focus`), same order as the old registry |
| `src/data/post-tags.json` | 44 sorted unique tags from the 40 posts |
| `src/data/post-categories.json` | The 10 categories in use |
| `src/lib/site.ts` | `SITE = { url, ...site.json }`, typed by an explicit `SiteConfig` interface |
| `src/lib/nav.ts` | `NAV_ITEMS` built from `navigation.json`; ids, section hrefs and generated service/industry groups stay in code |
| `src/lib/photos.ts` | `PHOTOS` built from `photos.json`, `src` resolved with `import.meta.glob("/src/assets/photos/*")`; new `getPhoto(key)` throws on an unknown key; `PhotoKey` is now `string` |
| `src/components/ui/HeroPhoto.astro`, `src/components/sections/PhotoBand.astro` | `PHOTOS[photo]` → `getPhoto(photo)` (one-line change each; needed because `PhotoKey` widened) |
| `src/components/layout/Footer.astro` | Headings, company/legal links and authority statement from `footer.json` |
| `src/components/animations/HowItWorksFlow.astro` | Steps from `process.json`; ids (which pick the icon) from position |
| `src/components/sections/Testimonials.astro` | Quotes from `testimonials.json` (component is on no page — audit Q4) |
| `src/layouts/ServicePillarLayout.astro` | Fixed headings, spec strip and `CLOSERS` from `layouts.json` |
| `src/layouts/IndustryLayout.astro` | Eyebrow, services/how headings and closer from `layouts.json` |

All data-file keys match the `file_config` inputs and the `_structures` values in
`cloudcannon.config.yml` (every structure key present on every item; no comments in any
JSON file). Configuration.md's outstanding checklist item "Data files exist and match their
`file_config` inputs" is now met.

### Posts collection check — no changes

- 40 posts, every one has exactly `title, summary, publishedDate, draft, author, category, tags` — the 7 schema keys (D11). No missing or extra keys; `draft: false` written everywhere.
- `publishedDate` is `YYYY-MM-DD` in every file (ISO 8601 date, one format). `z.coerce.date()` unchanged.
- No MDX, no inline HTML, no shortcodes in bodies → no snippets (matches plan.md).
- No co-located images; `heroImage` unused.
- All tags match `^[a-z0-9-]+$`; all categories are in `post-categories.json`.

### Verification

- `rm -rf dist .vercel .astro && pnpm build` passes; `pnpm check` 0 errors; `pnpm prerender:verify` 29/29; `pnpm sitemap:verify` 67/67; `pnpm redirects:build` regenerates `vercel.json` with no diff (scripts still import `site.ts` under tsx); `cloudcannon validate` (CLI 0.0.21) passes.
- HTML parity, all 68 pages vs the pre-migration build: **identical** after normalising only (a) whitespace between tags (`.map()` emits `</li><li>` where hand-written markup had `</li> <li>`; block/flex items, no rendered space), (b) the `data-astro-cid-*` attribute missing on the spec-strip `<abbr>`s (now rendered through `set:html`; every rule that styles `abbr`/`.sc` is global in `base.css`, none scoped), (c) `&nbsp;` entity → raw U+00A0 in the footer authority line (same character), (d) the order of two `<link rel="stylesheet">` tags on service pages (`building-materials.*.css` = HeroPhoto scope, `cross-docking.*.css` = ServicePillarLayout scope; disjoint selectors, so no cascade change). All CSS/JS/image asset filenames and hashes are byte-identical.

### Decisions and why

- **C2-1 — `site.ts` keeps an explicit `SiteConfig` interface and casts the JSON.** JSON widens `"US" | "CA"` and weekday codes to `string`; the cast restores the types `schema.ts` and pages relied on (skill: astro/content.md § Extracting TypeScript config). The narrow values are constrained in CloudCannon by `_select_data.countries` / `weekdays`. `url` stays a literal in `site.ts` (contract; `astro.config.mjs`, `scripts/*`, `vercel.json` mirror it).
- **C2-2 — `site.ts` imports `../data/site.json` relatively**, not via `@/`. Why: `scripts/verify-sitemap.ts`, `build-redirects.ts` and `verify-redirects.ts` import `site.ts` under tsx; a relative path keeps them independent of alias resolution. Every other import uses the `@/` alias (CLAUDE.md).
- **C2-3 — Nav industries CTA line is stored without the tagline** and `nav.ts` keeps prepending `SITE.tagline` (contract), so a tagline edit in `site.json` flows into the menu. The company CTA button stays `SITE.phone` / `tel:` (no phone copy in `navigation.json` — CLAUDE.md).
- **C2-4 — Footer `authorityNote` = only the statement line**; the loud PLACEHOLDER tag and the bold "Client to provide these authority numbers before launch." stay in `Footer.astro` as developer chrome (a code comment says to remove them once real numbers are in). The `&nbsp;` after each `#` is kept as a U+00A0 character in the JSON (written ` `), per `typography.ts`'s rule that non-breaking spaces are baked into copy — invisible to editors, keeps the number glued to its label.
- **C2-5 — Spec-strip facts render through a small formatter in `ServicePillarLayout`**: all-digit values get `tnum`; acronyms become `<abbr class="sc" title="…">` for ATL/US/CA (titles from a code map) or `<span class="sc">` otherwise. Why: reproduces today's markup exactly from plain `{ value, label }` data; presentation stays in the component.
- **C2-6 — `photos.ts` keeps its exports** (`PHOTOS`, `PhotoKey`, `photoForService`, `photoForIndustry`) and adds `getPhoto()`, which fails the build on an unknown key or a `src` not in `src/assets/photos/`. `PhotoKey` widened from a literal union to `string`, so the compile-time key check becomes this build-time check. Bad `focus` values fall back to `center`.
- **C2-7 — Photo `name`** (editor-facing label, not rendered) written from each key, e.g. `flatbed-ltl` → "Flatbed LTL", `home-band` → "Home — photo band".
- **C2-8 — Components read data defensively where an editor could clear a field** (`f.value ?? ""` in the spec strip; nulls in other fields render empty, as before for absent copy). No destructuring defaults.
- **C2-9 — Out of the contract, left in code:** interpolated strings that carry page data — service hero eyebrow `Service · {categoryLabel}` (label from `services.ts`, chunk 3), industry services eyebrow `Services we recombine for {industry}`, the `NN modes` counter, `Explore`, breadcrumbs, and the shared `Get a Quote` / `or call {phone}` hero CTAs.

### Open questions (default taken)

1. **Interpolated layout strings (C2-9)** — e.g. "Services we recombine for {industry}". Default: stay in code. Alternative: add `servicesEyebrowPrefix` to `layouts.industry` (needs a config + structure change).
2. **Footer placeholder chrome (C2-4)** — once the client supplies MC/USDOT numbers an editor can change `authorityNote`, but the red PLACEHOLDER box stays until a developer removes it. Default: accept (pre-launch dev task). Alternative: a `showPlaceholder` switch in `footer.json`.
3. **CLAUDE.md wording** — "`src/lib/site.ts` — NAP, phone, brand strings … One source of truth" and "change these, not the pages" now mean "change `src/data/*.json` (or CloudCannon); the singletons are the import surface". Default: leave CLAUDE.md to the orchestrator / final docs pass (out of this chunk's scope).
4. **Spec-strip acronym titles** (ATL/US/CA expansions) live in a code map; a new acronym an editor types renders as small caps without a `title`. Default: accept.

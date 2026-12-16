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

## Services (chunk 3)

Scope: plan.md chunk 3 — the `services` collection (12 entries), its Zod schema, the
`SERVICES` singleton rebuilt on the entries, and the 12 per-slug route files as thin
readers. Services are editable, not creatable (audit Q3), so every route file stays.
No industries, pages, visual-editing, `cloudcannon.config.yml`, `astro.config.mjs` or
`vercel.json` changes.

### Files

| File | What |
| --- | --- |
| `src/content/services/<slug>.md` (12) | Front matter only, no `_schema`, keys exactly as configuration.md's contract (`title, order, category, blurb, equityLine, schemaServiceType, pageTitle, description, animation, relatedSlugs, faqs, content_blocks`). `order` 1–12 = old `SERVICES` order; `pageTitle`/`description`/`relatedSlugs` from each route file; `animation` = the scene each route slots (all 12) |
| `src/content.config.ts` | `services` collection (glob loader), `content_blocks` = `z.discriminatedUnion("_type", …)` over the 4 service blocks; optional fields `.nullish()` |
| `src/lib/services.ts` | `SERVICES` built synchronously from `import.meta.glob("/src/content/services/*.md", { eager: true })` front matter, sorted by `order`; nulls mapped to `undefined`. Exported names/types unchanged (`ServiceItem`, `SERVICES_BY_CATEGORY`, `SERVICE_CATEGORY_LABEL`, `getService`, `getIndustriesForService`). `INDUSTRIES` untouched (chunk 4) |
| `src/components/service-blocks/` | `ServiceText`, `CargoGrid`, `FeatureGrid`, `CostCompare` (one per `_type`, beside their structure files), `SectionHead` (shared eyebrow/heading/paragraph), `ServiceBlocks` (dispatcher), `index.ts` (`_type` → component map), `look.ts` (per-page presentation), `ServicePage` (entry → `ServicePillarLayout` + blocks) |
| `src/lib/typography.ts` | `+ inlineMarkdown()` — bold/italic/links + small caps, for the `cost_compare` explainer |
| `src/pages/services/<slug>.astro` (12) | Thin readers: `prerender = true` on line 1, import the hero-art scene, `<ServicePage slug look>` |

### Verification

- `rm -rf dist .vercel .astro && pnpm build` passes (no warnings); `pnpm check` 0 errors (4 pre-existing hints); `pnpm prerender:verify` 29/29; `pnpm sitemap:verify` 67/67; `npx @cloudcannon/cli validate .` passes. A second clean build is byte-identical to the first.
- Field completeness (scripted): every file has exactly the schema's 12 keys; every block, FAQ, grid item, price table and price row has exactly its structure value's keys; every `relatedSlugs` value names an entry; computed URL `/services/<slug>/` ↔ `services/<slug>/index.html` for all 12. No `{"` template artifacts.
- HTML parity, all 68 pages vs the pre-migration build (norm2: hashed names, `data-astro-cid-*`, inter-tag whitespace, stylesheet links ignored): **56 pages identical**, including `/`, `/services` and every page that reads `SERVICES` (menu, footer, OG, 404, quote form). The 12 service pages differ only in (a) the inlined scoped CSS block, (b) unified class names — `t-h2`/`pillar-section__h2` → `svc-h2` (+ `svc-h2--w22|26|30`), `t-lede`/`pillar-section__lede` → `svc-lede` (+ `--spaced`), `vol-ltl__bullets`/`ftl-bullets` → `svc-list`, `modes-grid` → `svc-tiles`, (c) `&` → `&amp;` in three strings (same character), and (d) one copy-markup change: "HOS" in Distressed Load Recovery's "Driver Down" tile is now small-capped (C3-5).
- Screenshots at 1280px (reduced motion, reveals forced), baseline vs new: `/`, `/services` and 10 service pages **0.000 %**; Flatbed / Open Deck 0.004 % (the "RGN" tile title, C3-5); Distressed Load Recovery 0.024 % ("HOS", C3-5). Page heights identical on all 14.

### Decisions and why

- **C3-1 — `SERVICES` reads the entry files through an eager `import.meta.glob` of the `.md` front matter**, not `getCollection()` (audit D3/D4 default). Why: ~30 consumers call it at module scope (nav, OG registry, schema, layouts); a sync read keeps every call site unchanged. The route files still read their entry with `getEntry()`, so Zod validates every file on each build. `services.ts` is not imported by any `scripts/*` (tsx), so the Vite-only `import.meta.glob` is safe there.
- **C3-2 — One `ServicePage` component does the page; route files only keep the URL, the hero scene and the look.** Every route keeps `export const prerender = true` on line 1 (Q3: no dynamic route).
- **C3-3 — Hero-art scenes stay imported by each route** (slotted into `hero-art`) instead of resolved from the hidden `animation` name. Why: Astro bundles the CSS of every component a page imports, so a name → component map would ship all twelve scenes' styles on every service page and change each page's CSS. `animation` records the scene for reference and chunk 8. It is record-only, so it is not editable: `cloudcannon.config.yml` gives it `hidden: true` (chunk 1, the skill's rule for developer-only fields), so editors never see it in the data editor or the sidebar. Every other key in the entries drives the rendered page.
- **C3-4 — Per-page presentation lives in code as a typed `look` prop** (`look.ts`): heading measure 22/24/26/30 ch, `bullets: "plain"` (volume-ltl, full-truckload had un-numbered lists — the global `.svc-bullets` numbering in `flourish.css` never applied to them), `grid: "plain"` (transloading's tiles had no diagonal sweep). Why: these were per-page design choices, not content; the contract's keys have no slot for them, and keeping them reproduces every page at 0 % pixel diff. Class names were unified per variant; the global `motion.css`/`flourish.css` rules for `.svc-bullets`, `.svc-grid`, `.cargo-grid` still apply exactly where they did.
- **C3-5 — Small caps are a render rule per field, not stored markup** (audit D5): headings, paragraphs, tile titles/bodies and price-table titles go through `smallCapsAcronyms`; eyebrows, bullets and cargo names stay plain — which is what the hand-written pages did everywhere but one tile ("HOS expired…", now small-capped like every other tile acronym). Separately, the "RGN" tile title on Flatbed / Open Deck used to render at body-text size and muted colour (the page's scoped `.svc-grid span` rule caught its `<span class="sc">`); it now matches the other five titles. Both are accepted as consistency fixes.
- **C3-6 — `cost_compare.lede` renders with a small inline-Markdown helper** (`inlineMarkdown`: `**bold**`, `*italic*`, `[link](url)`, acronyms small-capped, newlines collapsed) into the existing `<p>`. Why: matches the input's toolbar (bold/italic/link), stays synchronous, and avoids a `<p>` inside `<p>`. `titleNote` is stored without its "— " lead-in; the component adds it.
- **C3-7 — Non-breaking spaces kept as U+00A0 characters** in content ("750 cubic feet", "2 hours", "4 hours", "150,000 lbs"), per C2-4.
- **C3-8 — Blocks render nothing for empty optional parts** (eyebrow, paragraph, empty list, missing price table, empty total row) and read every field with `??` guards — content fields arrive as `null`.
- **C3-9 — Unknown `_type` renders nothing** in `ServiceBlocks` (Zod already rejects it at build).

### Open questions (default taken)

1. **`look` is invisible to editors** — a heading an editor lengthens on Freight Brokerage still wraps at 30 ch; a new `service_text` with bullets on Volume LTL gets the plain list. Default: accept (presentation stays in code). Alternative: a hidden/select `look` field per entry (config + structure change).
2. **HOS / RGN rendering changes (C3-5)** — Default: accept as fixes. Alternative: a per-item "no small caps" escape, not worth the field.
3. **`animation` is informational (C3-3)** — checked after the orchestrator's follow-up: it is already `hidden: true` in `cloudcannon.config.yml` (services `_inputs`). That's the skill's treatment for developer-only keys, so there's no config change. No other key added in this chunk is record-only. Alternative: drop the key from the contract, schema and content (needs a chunk-1 contract change).
4. **Visual-editing re-render of blocks (chunk 8)** — registered block components re-rendered in the browser get only block data, not the route's `look`; a live preview would show default widths/list style until save. Default: chunk 8 passes `look` through (e.g. from the route via a data attribute) or accepts the preview-only difference.
5. **CLAUDE.md "Add a mode here first" for `src/lib/services.ts`** is now "add `src/content/services/<slug>.md`, a route file and a photo". Default: orchestrator's docs pass (as C2 open question 3).
6. **All four block components' CSS ships on every service page** (one dispatcher imports all four). Scoped, so no visual effect; a few hundred bytes. Default: accept.

## Industries (chunk 4)

Scope: plan.md chunk 4 — the `industries` collection (4 entries), its Zod schema, the
`INDUSTRIES` singleton rebuilt on the entries, and the 4 per-slug route files as thin
readers. Industries are editable, not creatable (user decision), so every route file
stays. Plus one cross-phase fix: `inlineMarkdown()` link URLs. No pages, visual-editing,
`cloudcannon.config.yml`, `astro.config.mjs` or `vercel.json` changes.

### Files

| File | What |
| --- | --- |
| `src/content/industries/<slug>.md` (4) | Front matter only, no `_schema`, keys exactly as configuration.md's contract and `.cloudcannon/schemas/industry.md`, in that order. `order` 1–4 = old `INDUSTRIES` order; `challengesSection`/`cargoSection`/`whySection` eyebrow, heading, lede from each route file (inline `<span class="sc">` stripped to plain acronyms, line breaks collapsed); `whySection.lede` = old `whyComet`; `pageTitle`/`description` from each route file; `animation` = the scene each route slots |
| `src/content.config.ts` | `industries` collection (glob loader); section intros are `{ eyebrow, heading, lede }` objects; optional fields `.nullish()` |
| `src/lib/services.ts` | `INDUSTRIES` built synchronously from `import.meta.glob("/src/content/industries/*.md", { eager: true })`, sorted by `order`; nulls → `undefined`; `whyComet` ← `whySection.lede`. `IndustryItem`, `getIndustriesForService` and every consumer (nav, home band, hub, OG registry, schema, layout) unchanged |
| `src/components/industry/IndustryPage.astro` | Entry → `IndustryLayout` + the three body sections; owns the CSS the four routes each carried (identical except the heading measure) |
| `src/pages/industries/<slug>.astro` (4) | Thin readers: `prerender = true` on line 1, import the hero-art scene, `<IndustryPage slug headingWidth>` |
| `src/lib/typography.ts` | `inlineMarkdown()`: a link renders as `<a>` only for `http:`/`https:`/`mailto:`/`tel:` or site-relative (`/path`, `#anchor`) URLs; anything else (`javascript:`, `data:`, `vbscript:`, `//host`, `/\host`, bare relative) renders the link text only |

`src/pages/industries/index.astro` (the hub) is untouched — it is chunk 5's `pages` entry.

### Verification

- `rm -rf dist .vercel .astro && pnpm build` passes; `pnpm check` 0 errors (4 pre-existing hints); `pnpm prerender:verify` 29/29; `pnpm sitemap:verify` 67/67; `npx @cloudcannon/cli validate .` passes.
- Field completeness (scripted): every file has exactly the schema file's 15 keys in order, every challenge `{challenge, answer}`, every section intro `{eyebrow, heading, lede}`; every `serviceSlugs` value names a services entry; no body; no `{"` artifacts. URL `/industries/<slug>/` ↔ `industries/<slug>/index.html` for all 4.
- HTML parity vs the pre-migration baseline (norm2): 52 pages identical, including `/`, `/industries` and every other page that reads `INDUSTRIES` (menu, footer, OG, 404); the 12 service pages are identical to the chunk-3 build. The 4 industry pages differ only in (a) the scoped CSS now ships from the shared component's stylesheet instead of each route's inline `<style>`, (b) `ind-h2--w28|w30` modifier classes on manufacturing/machinery headings, (c) `&` → `&amp;` in one eyebrow (same character). Visible text, links, images, `<title>` and meta description unchanged.
- Screenshots at 1280px (reduced motion, reveals forced), baseline vs new: `/`, `/industries`, the 4 industry pages and `/services/hotshot` **0.000 %**; `/services/flatbed-open-deck` 0.004 % (the accepted chunk-3 RGN tile). Page heights identical.

### Decisions and why

- **C4-1 — Same pattern as chunk 3 (C3-1/C3-2/C3-3):** eager `import.meta.glob` keeps `INDUSTRIES` synchronous for its module-scope consumers; the route reads its entry with `getEntry()` so Zod validates every file on each build; hero-art scenes stay imported per route (no name → component map), so `animation` is record-only and stays `hidden: true` (already set in chunk 1's config).
- **C4-2 — Heading measure is a per-page prop in code** (`headingWidth`: 26 default, 28 manufacturing, 30 machinery), as C3-4. Presentation, not content; reproduces 0 % pixel diff.
- **C4-3 — Small caps per field, matching what the hand-written pages did:** section headings and the problems/cargo paragraphs go through `smallCapsAcronyms`; eyebrows, challenge/answer tiles, cargo tags and the why-Comet paragraph stay plain text (they were plain before — "GCs" and "BOL" in the why paragraphs, "RGN", "POD", "QA", "DCs" in tiles). Keeps production identical.
- **C4-4 — A section renders only when it has a heading, paragraph or items**; eyebrow/heading/paragraph/list each render only when set (fields arrive as `null`). Today all four entries fill every field, so nothing changes.
- **C4-5 — Every editor-visible key renders:** `title` (heading, menu, hub, OG), `order` (menu/listing order), `blurb` (home band, menu), `serviceSlugs` (services manifest, hub, JSON-LD), `equityLine`, `heroLede`, `buyer` (hero), `cargoExamples`, `challenges`, the three section intros (body), `pageTitle`, `description` (head). `animation` is the only developer-only key and is hidden.
- **C4-6 — `inlineMarkdown()` allow-list** rather than a block-list, so new schemes (`file:`, `blob:`) are refused by default. Bare relative links (`foo.html`) are refused too — on a site with no trailing slash they resolve unpredictably; editors use `/path`. No existing content has a Markdown link, so output is unchanged.

### Open questions (default taken)

1. **Why-Comet paragraph is not small-capped** while the other two section paragraphs are (C4-3). Default: keep (identical output). Alternative: small-cap it too — changes "GCs" (construction) and "BOL" (manufacturing) to small caps, a two-word visual diff.
2. **`headingWidth` is invisible to editors** (as C3 open question 1). Default: accept.
3. **Visual-editing re-render (chunk 8)** gets entry data, not the route's `headingWidth`; a live preview of a section heading would show 26 ch until save on two pages. Default: chunk 8 passes it through or accepts the preview-only difference.
4. **`IndustryPage` lives in `src/components/industry/`**, not a `*-blocks` folder, since industries have no block array. Default: keep; chunk 8 registers it there if needed.

## Pages (chunk 5)

The 11 hand-built marketing and legal pages are now `pages` collection entries in `src/content/pages/`, rendered through one block component per `_type`. Route files are thin readers that keep every URL and `prerender = true`; a prerendered catch-all serves pages editors add.

### Files

| File | Change |
| --- | --- |
| `src/content/pages/*.md` (11) | `index`, `why-comet`, `carriers`, `contact`, `get-a-quote`, `locations/atlanta`, `services`, `industries`, `blog` → `_schema: page_builder` (`content_blocks`); `privacy`, `terms` → `_schema: default` (Markdown body, `showContact`). Copy is today's text verbatim; titles keep today's `<title>` strings |
| `src/content.config.ts` | `pages` collection (glob `**/*.md`): `z.union([pageBuilderSchema, defaultPageSchema])`; `pageBlock` is a `z.discriminatedUnion("_type", …)` over all 23 block types; optional fields `.nullish()` |
| `src/components/sections/*.astro` | Existing sections take props (Hero, PhotoBand, TrustStrip, ModeSelector, CometDifference, IndustriesBand, HowItWorks, CoverageMap, StatBand + `animations/StatCountUp`, QuoteCTA, Testimonials). New: PageHero, OriginStory, MissionVision, NumberedCards, ChecklistPanel, ContactDetails, QuoteFormBlock, LocationDetails, ServiceListing, IndustryListing, PostList, RichText, Wrap. Each page's CSS moved verbatim into the block that renders it |
| `src/components/sections/index.ts`, `PageBlocks.astro`, `looks.ts` | `_type` → component map (type-checked against the schema union) and the dispatcher; `look` names the page's visual variant |
| `src/components/page/PageView.astro`, `TextPage.astro` | Entry → `BaseLayout` + blocks, or the legal text layout for default-schema entries |
| `src/pages/{index,why-comet,carriers,contact,get-a-quote,privacy,terms}.astro`, `locations/atlanta.astro`, `services/index.astro`, `industries/index.astro`, `blog/index.astro` | Thin readers: `<PageView id look />` (+ the LocalBusiness / Blog JSON-LD they already emitted) |
| `src/pages/[...slug].astro` | New. Prerendered catch-all over entries with no route file of their own (routed ids read from `src/pages` at build time); throws on ids under `blog/`, `og/`, `api/` |
| `src/lib/og/pages.ts` | Static cards' headlines now read from the entries (same text, PNGs byte-identical); every non-routed entry gets a card at `/og/page-<id with / → ->>.png` |
| `src/lib/typography.ts` | `accentHtml`, `plainText`, `lineBreaks`, `blockMarkdown` helpers |
| `src/lib/site.ts` | `fillSiteTokens()` — `{phone}` / `{email}` in a page description |
| `cloudcannon.config.yml` (chunk 1) | `pages` description comment documents `{phone}` / `{email}` |
| `origin_story`, `numbered_cards`, `comet_difference` structure values (chunk 1) | `heading` is a `textarea` ("Press Enter to break the heading onto a new line") — these headings carry line breaks today |

### Verification

- `rm -rf dist .vercel .astro && pnpm build` passes; `pnpm check` 0 errors (4 pre-existing hints); `pnpm prerender:verify` 30/30; `pnpm sitemap:verify` 67/67; `npx @cloudcannon/cli validate .` passes.
- HTML vs the build just before this chunk (normalised): 64 pages identical. `/` and `/services` differ only by two removed HTML comments. `/privacy` and `/terms` differ by Markdown typography (see open question 1). Against the pre-migration baseline the only other diffs are the 10 service/industry pages chunks 3–4 already accounted for. All 27 OG PNGs byte-identical.
- Screenshots baseline vs new (reduced motion, reveals forced), 1280px and 390px: all 9 page-builder pages **0.000 %**, plus `/services/flatbed-ltl` and `/industries/construction` 0.000 % at 1280. `/privacy` 0.298 % / 0.598 %, `/terms` 0.749 % / 1.769 % (open question 1).
- Catch-all proof: scratch entries `zz-test-page` (page builder) and `zz-guides/text-test` (default, nested) built to `/zz-test-page` and `/zz-guides/text-test`, both in `sitemap-0.xml` (sitemap guard 69/69), self-canonical, indexable, with `og:image` → `/og/page-zz-test-page.png` / `/og/page-zz-guides-text-test.png` (both generated). Entries deleted and rebuilt afterwards. Guards still bite: dropping `prerender` from `[...slug].astro` fails `prerender:verify`; removing the scratch URL from the sitemap fails `sitemap:verify`.
- Field completeness (scripted): every key and visible input in each of the 23 structure values is read by its component.

### Decisions and why

- **C5-1 — Per-page `look` in code**, as C3-4/C4-2. The nine pages each styled the same kind of block differently (`why-hero`, `car`, `loc`, `services-hero`…); `look` selects the class prefix so each page's CSS carries over verbatim and renders at 0 %. Presentation, not content, so editors never see it.
- **C5-2 — "Inset" blocks render inside the preceding hero** (`checklist_panel`, `contact_details`, `quote_form`, `location_details`, `numbered_cards` list). That is where those pages placed them; the dispatcher groups them so the block list stays flat for editors.
- **C5-3 — Headings keep their line breaks.** HTML headings keep `<br>` and accent spans (`accentHtml` keeps only those); plain-text headings use real newlines, rendered as `<br/>`. Deviates from configuration.md D6 (headings as single lines) because dropping the breaks would reflow production headings.
- **C5-4 — Values that equal Site settings stay literal in copy** (founding year in prose, "Comet National Shipping Company", "Atlanta, GA", the site URL in legal text), following config OQ1/OQ2. Descriptions use `{phone}` / `{email}` tokens, filled from `site.ts`, because the contact description is the one place the number appeared in page copy.
- **C5-5 — Code-owned bits:** the blog dateline ("Atlanta, GA" · Est. year · live post count), the carriers mail subject, the ticker (from `SERVICES`), and the contact block on text pages (from `SITE`). These are derived data, not copy.
- **C5-6 — Every block's CSS ships on every page-builder page** (the dispatcher imports all 23). No block styles are global, so nothing leaks; cost is a few KB of CSS per page.
- **C5-7 — Accent and injected-paragraph rules are `:global()`**, scoped under their block class. Markup from `set:html` doesn't carry Astro's scope attribute; without this the accent colour silently disappeared.
- **C5-8 — Empty `testimonials.ids` shows all testimonials**; an empty optional field never renders an empty wrapper.
- **C5-9 — Catch-all derives routed ids from `src/pages`**, so adding a route file takes an entry over with no list to maintain.

### Open questions (default taken)

1. **Legal pages now go through the site Markdown pipeline** (smartypants, small caps, GFM autolinks): straight quotes become curly, "IP" small-capped, the bare site URL becomes a link, headings get ids. Visible at 0.3–1.8 % on `/privacy` and `/terms`. Default: accept (matches blog typography). Alternative: render the legal body with a plain renderer (no smartypants/autolinks) for identical output.
2. **`look` is invisible to editors**: a page created in CloudCannon gets the default hero/CTA styling. Default: accept; a `look` select could come later.
3. **`blockMarkdown` (rich_text, origin_story body) has no backslash-escape support** — a literal `*` or `#` at line start needs rewording. Default: accept.
4. **Chunk 9 note:** inset blocks nested in the hero and `nth-child` selectors on the services/industries listing groups are sensitive to extra editable wrappers; chunk 9 should wrap without adding siblings.
5. **Catch-all reserved prefixes** (`blog/`, `og/`, `api/`) fail the build rather than skipping the entry, so a bad slug is caught at build, not silently missing. Default: keep.

### User answer (recorded by orchestrator)

- **Legal pages typography** — keep the site Markdown pipeline (smart quotes, small caps, autolinked URL, heading ids) for privacy and terms. No plain renderer.

## Verification (chunk 6)

Whole-site route check after Phase 3, against the pre-migration production build (`baseline/static`, built from `bbe81a2`). One small cross-phase fix first.

### Files

| File | Change |
| --- | --- |
| `src/lib/og/pages.ts` | `STATIC_CARDS` no longer hardcodes each page's hero headline as a `title` fallback (it is `Omit<OgPage, "title">`); the card title is read from the page entry via `headlineFor` (hero title, else `<title>` before " \| "), falling back to "Comet National" like editor-created pages. Removes copy duplicated from `src/content/pages/*`. All 27 `/og/*.png` byte-identical to baseline |

### Results

| Check | Result |
| --- | --- |
| `pnpm check` | 0 errors, 0 warnings, 4 hints (pre-existing `is:inline` hints) |
| `pnpm prerender:verify` | pass — 30/30 `.astro` routes prerendered |
| `rm -rf dist .vercel .astro && pnpm build` | pass |
| `pnpm sitemap:verify` | pass — 67/67 pages; `sitemap.xml`, `sitemap-index.xml`, `sitemap-0.xml`, `robots.txt`, `blog/rss.xml` byte-identical to baseline |
| `pnpm redirects:verify` | not runnable offline — it curls live legacy hosts and exits without `STAGING`/`PROD`. Substitute: `pnpm redirects:build` regenerates `vercel.json` identically and `git diff bbe81a2 -- vercel.json` is empty |
| `npx @cloudcannon/cli validate .` | pass |
| Built file set | identical to baseline outside `_astro/` (same 68 HTML pages, same OG/blog OG PNGs — all byte-identical) |
| HTML, all 68 pages | Normalised (hashes, scope ids, whitespace, comments, `<style>`/stylesheet links, `<br/>`): **54 identical**. 14 differ, all classified below |
| Screenshots 1280px, all 68 pages | 65 at **0.000 %**; `/services/flatbed-open-deck` 0.004 % (RGN tile, accepted C3-5); `/services/distressed-load-recovery` 0.024 % (HOS, accepted C3-5); `/privacy` 0.298 %, `/terms` 0.749 % (legal typography, accepted). Page heights identical on all 68 |
| Screenshots 390px, 12 non-blog top pages | 10 at **0.000 %**; `/privacy` 0.598 %, `/terms` 1.769 % (accepted). Heights identical |
| Photos (editor build, `PUBLIC_EDITOR_BUILD=true`, pre = `bbe81a2` worktree) | `/`, `/why-comet`, `/services/dry-van-ltl`, `/industries/construction`, `/locations/atlanta` at 1280 and 390, plus the other 20 photo-bearing pages at 1280: all **0.000 %** apart from the same accepted RGN/HOS diffs; same image file per page, every image loaded (no broken `<img>`, no 4xx/5xx in either server log). Blog post `/blog/2026-05-14-flatbed-securement-101-…` 0.000 % (posts carry no photos) |

Screenshot method: Playwright Chromium, DSF 1, `reducedMotion: reduce`, animations/transitions off, `[data-reveal]` forced visible; photo runs scroll the full page and wait for every `<img>` before capture. Pixel threshold: any channel > 16.

### HTML differences, classified

| Pages | Difference | Status |
| --- | --- | --- |
| `/services/dry-van-ltl`, `/distressed-load-recovery`, `/freight-brokerage`, `/warehousing-fulfillment`, `/industries/machinery-equipment`, `/manufacturing-industrial` | Section `<h2>` gains a width modifier class (`svc-h2--w22/26/30`, `ind-h2--w28/30`) replacing per-page scoped widths | Markup only, 0 px (C3/C4) |
| `/services/full-truckload`, `/volume-ltl`, `/transloading`, `/flatbed-ltl` | Per-page classes (`t-h2`, `t-lede`, `pillar-section__h2`, `ftl-bullets`, `modes-grid`…) replaced by shared `svc-*` classes | Markup only, 0 px (C3) |
| `/services/distressed-load-recovery` | "HOS" tile wrapped in `<span class="sc">` | Accepted (C3-5) |
| `/services/flatbed-open-deck`, `/freight-brokerage`, `/warehousing-fulfillment`, `/industries/machinery-equipment`, `/locations/atlanta` | `&` → `&amp;`, `"` → `&quot;` in text | Equivalent HTML, 0 px |
| `/privacy`, `/terms` | Site Markdown pipeline: curly quotes, small caps, autolinked URL, heading ids | Accepted (user answer, chunk 5) |
| All page-builder/service/industry pages (before stripping CSS) | Stylesheet bundles renamed/split (`_slug_.css`), page CSS moved into block components, two HTML comments dropped | Build-internal, 0 px |

No unaccepted visible change was found. The flatbed-open-deck RGN fix is CSS-only (the tile's HTML is unchanged), which is why it shows only in screenshots.

### Decisions and why

- **C6-1 — OG static card headline fallback is "Comet National", not a hardcoded per-page headline.** A missing entry would already fail its route's build, so the per-page fallback could only ever mask copy drift; matches `PAGE_ENTRY_PAGES`.
- **C6-2 — HTML compared with CSS stripped.** Chunks 3–5 moved page CSS into components by design; that changes bundle names and `<style>` placement on every page without changing rendering. Visual equality is proven by the screenshots instead.
- **C6-3 — `redirects:verify` substituted** by regenerating `vercel.json` and diffing it against `bbe81a2`: the script tests deployed hosts, which this check can't reach and which nothing in Phase 3 touched.
- **C6-4 — Photo comparison uses editor builds on both sides** because `/_vercel/image` 404s outside Vercel; the main tree was rebuilt afterwards as a normal production build (uses `/_vercel/image`).

### Open questions (default taken)

1. **`pnpm redirects:verify` against staging** should run after the first preview deploy (`STAGING=<preview url> pnpm redirects:verify`). Default: leave for the build/deploy phase.
2. **Pre-existing 1–2 px horizontal overflow at 390px** on `/services`, `/industries` (391 px) and `/why-comet` (392 px), identical in the baseline. Not a migration regression. Default: leave.

# Phase 2 — Configuration (chunk 1)

Scope: plan.md chunk 1 — every collection, data file and build setting, schemas, and
the block structures. Inputs: audit.md (incl. User answers: Q0 full structure, Q2 editors
create pages, Q3 services/industries not creatable, others default), plan.md.

Nothing in `src/` routes, components, layouts, `astro.config.mjs`, `vercel.json` or
production behaviour changed. `pnpm check` (0 errors), `pnpm prerender:verify` (29/29),
`pnpm build`, `pnpm sitemap:verify` (67/67) all pass after the change.
`npx @cloudcannon/cli validate` (v0.0.21) passes on every file. All literal icons were
checked against the schema's icon enum.

## Files written

| File | What |
| --- | --- |
| `cloudcannon.config.yml` | Collections, groups, data_config, file_config, `_select_data`, shared `_structures`, `_editables`, markdown, paths, timezone |
| `.cloudcannon/initial-site-settings.json` | Build settings (matches CLAUDE.md § CloudCannon) |
| `.cloudcannon/schemas/{page,page-builder,post,service,industry}.md` | Schemas |
| `.cloudcannon/styles/editor.css` | `span.accent` style for accented headlines |
| `.cloudcannon/README.md` | Editor-facing README |
| `src/components/sections/*.cloudcannon.structure-value.yml` (23) | Page-builder block structures, co-located with the section components |
| `src/components/service-blocks/*.cloudcannon.structure-value.yml` (4) | Service-body block structures (new folder; chunk 3 puts the block components here) |
| `.gitignore` | `+ .cloudcannon/migration/*.schema.json` (skill rule: never commit the downloaded schemas) |

Downloaded (gitignored): `.cloudcannon/migration/cloudcannon-config.latest.schema.json`,
`cloudcannon-initial-site-settings.schema.json`.

## Checklist

Shared (configuration.md § Verification checklist) + Astro.

- [x] Schemas downloaded before writing config
- [x] Structures — four rules in the config: every array/object input has `type` + full-path `options.structures` (arrays of primitives use `[*]`); every structure value has `preview` with a key lookup + literal fallback and `picker_preview`; nested objects have `type: object` + `preview.icon`. **Rule 1 (field completeness in content) is for chunks 2–5** — the contract below lists every key
- [x] `npx @cloudcannon/cli validate` passes
- [x] `cloudcannon.config.yml` exists, valid YAML, no anchors/aliases/merge keys, no `source`
- [x] Build settings nested under `build`; `ssg: astro`; `node_version: "22"`; pnpm pinned in install command
- [x] Build command alone produces the full output (`pnpm build` = `astro build`; OG PNGs, sitemap and alias are generated inside it)
- [x] `.cloudcannon/README.md` written
- [x] `collections_config` entry for every collection (pages, posts, services, industries, data); no defunct keys; no non-content dirs
- [x] No single-file collections; `collection_groups` set (Website / Blog / Settings)
- [x] Every collection has a `url` (trailing slash — see D2) or `disable_url: true`
- [x] Computed URL = built path, checked against `.vercel/output/static`: 40/40 posts, 12/12 services, 4/4 industries, 11/11 planned pages (index, why-comet, carriers, contact, get-a-quote, locations/atlanta, services, industries, blog, privacy, terms). **Re-run in chunks 3–6 on the real files**
- [x] Every visible field has an explicit input; developer keys hidden (`_schema`, `_type`, `animation`, `defaultOgImage`)
- [x] Every select/multiselect has options (`_select_data`, `data.*` or `collections.services`); none empty
- [x] Enum-like keys in structure values (`variant`, `tone`, `actions`, `visual`, `format`, `source`, `focus`) have inputs on the structure value itself
- [x] `file_config` is array format
- [x] `paths.uploads` = `public/images` (static/markdown images); optimized photos override per input to `/src/assets/photos` with `static: ""`; post `heroImage` uploads relative (`image()` is co-located)
- [x] `_enabled_editors`: visual first on every page-building collection; `[data]` on the data collection
- [x] No markdown tables in content → `markdown.options.table` off and no table button; strikethrough on (Astro GFM); subscript/superscript/underline off
- [x] `type: markdown` inputs each have their own `options`
- [x] Zod: every post field has an input; Zod limits mirrored (`title` 3–120, `summary` 10–320, required fields)
- [x] Existing content checked against new rules (all 40 posts have a category; all 44 tags match `^[a-z0-9-]+$`)
- [x] `add_options` limit Add to creatable schemas; `disable_add` on services, industries, data
- [x] Creatable schemas: `page_builder` has `new_preview_url: /`; `default` page and posts open with `editor: content`
- [x] MDX gate: no `.mdx` files → N/A. No `_snippets` needed (plan.md Global decisions)
- [ ] Every `_schema` value in files is a key under its collection's schemas — **chunks 3–5** (only `page_builder` is used; services/industries/default pages set none)
- [ ] Every schema-default / template-fallback pairing and boolean conditional render — **chunks 3–5** (contract lists every switch)
- [ ] Data files exist and match their `file_config` inputs — **chunk 2**

Not-yet-existing paths the config points at (all created by later chunks): `src/content/pages/`,
`src/content/services/`, `src/content/industries/`, every `src/data/*.json`. Until then those
collections are empty in CloudCannon and every `data.*` select has no options.

## Decisions and why

- **D1 — Build settings as CLAUDE.md § CloudCannon.** `install_command: npx pnpm@11.0.8 install --frozen-lockfile`, `build_command: pnpm build`, `output_path: .vercel/output/static`, `node_version: "22"`, `PUBLIC_EDITOR_BUILD=true`, `mode: hosted`. Why: decided and documented; the skill's adapter table gives the same output path.
- **D2 — Collection URLs end in a slash** (`/[full_slug]/`, `/blog/[slug]/`, `/services/[slug]/`, `/industries/[slug]/`). This **overrides plan.md's "no trailing slashes"**. Why: the skill's Astro rule — `build.format: "directory"` builds `dir/index.html` (confirmed in `.vercel/output/static`), and the CloudCannon URL must be the built path regardless of `trailingSlash: "never"`. This affects only CloudCannon's preview mapping; production canonical URLs (no slash, Vercel 308s) are untouched.
- **D3 — Pages URL is `/[full_slug]/`**, so `locations/atlanta.md` maps to `/locations/atlanta/` and `index.md` to `/`. Hubs live in `pages` as `services.md`, `industries.md`, `blog.md` (no overlap with the `services`/`industries` collection folders).
- **D4 — Two block sets, one discriminator.** `_structures.page_blocks` (23 values from `src/components/sections/`) for `pages.content_blocks`; `_structures.service_blocks` (4 values from `src/components/service-blocks/`) for `services.content_blocks`. Discriminator `_type` (default `id_key`). This **narrows plan.md's "one shared set"**. Why: service bodies render inside `ServicePillarLayout`'s body slot with its typographic CSS; full-width page sections (heroes, photo bands) would break that layout, and heading/list blocks for the slot would be near-duplicates with different CSS on pages.
- **D5 — Field names are camelCase**, matching the TS types (`equityLine`, `schemaServiceType`, `serviceSlugs`, `heroLede`, `cargoExamples`, `phoneE164`) and the post frontmatter (`publishedDate`). Exceptions are skill conventions: `content_blocks`, `_type`, `_schema`. `_type` values are snake_case.
- **D6 — Accented headlines are `type: html` with editor styles** (`span.accent` in `.cloudcannon/styles/editor.css`, toolbar = style + undo/redo/removeformat only). Applies to `home_hero.title`, `home_hero.lede`, `page_hero.title`, `how_it_works.heading`, `quote_cta.heading`. Why: the skill's preferred treatment for inline accent spans. Every other copy field is plain text (`text`/`textarea`); `<br/>`, `&nbsp;` and `<span class="sc">` are stripped (layout and acronym small caps stay a render concern — audit D5).
- **D7 — Nothing that lives in `SITE` is copied into a page field.** Blocks that show phone/email/address read `site.json` and expose a switch (`showPhone`, `actions`, `showContact`) or split text around the value (`checklist_panel.textBeforeEmail/textAfterEmail`). Why: CLAUDE.md — duplicating the phone number into a page is a bug.
- **D8 — Service/industry hero photo stays keyed by slug** (photo id = page slug), so neither collection has a photo field. Photos become editable data: `src/data/photos.json` (`data_config.photos`), selected elsewhere by `id`. Why: keeps `photoForService/photoForIndustry`'s existing rule; lets editors fix alt text and swap images without code.
- **D9 — `ServicePillarLayout` CLOSERS and both layouts' fixed headings move to `src/data/layouts.json`**, replacing plan.md's `cta` data file. Why: they're one group — shared chrome of the two sibling layouts; QuoteCTA copy differs per page, so it's inline on its block (`quote_cta`) instead.
- **D10 — How it works steps → `src/data/process.json`.** They appear on home, every service and every industry page through `HowItWorksFlow`.
- **D11 — Posts: schema holds only the 7 keys every post uses; `remove_extra_inputs: false`.** `heroImage`, `heroAlt`, `updatedDate`, `ogImage` have inputs (shown when a file has them) but are not in the schema. Why: the first edit writes every schema key; a `null` `heroImage` fails `image().optional()` and a `null` `updatedDate` coerces to 1970. The autogen pipeline's Zod contract stays untouched. `category` is `required` in the editor (stricter than Zod, which would reject the `null` an empty select writes).
- **D12 — Post tags/categories are datasets with `allow_create: true`** (`post-tags.json`, `post-categories.json`). New file path keeps the date-prefixed filename: `{publishedDate|year}-{publishedDate|month}-{publishedDate|day}-{title|slugify}.md`.
- **D13 — Pages Add button:** `Page` (`page_builder`, Visual Editor, `new_preview_url: /`) and `Text page` (`default`, Content Editor). One-off pages share `page_builder` and are never offered as copies; README tells editors not to delete/rename them. `disable_add_folder: true` (avoids editor-made folders colliding with `/services/*`, `/industries/*`, `/blog/*`).
- **D14 — Services/industries:** `disable_add`, `disable_add_folder`, `disable_file_actions` (Q3; filenames are slugs the route files and photo keys depend on). `order` field drives list order (`sort_options` on it).
- **D15 — Data collection:** one `data` collection over `src/data/*.json`, `disable_url`, no add/move/delete, `[data]` editor; per-file inputs in `file_config`.
- **D16 — timezone `America/New_York`** (Atlanta).

## Open questions (default taken)

1. **Privacy/terms bodies interpolate `SITE` inline** ("email X or call Y"). Default: the closing contact block renders from `site.json` via `showContact: true`; the one inline sentence in "Your choices" is written literally in the Markdown body (chunk 5). Alternative: keep privacy/terms as hard-coded routes outside the collection.
2. **Locality in copy** (`page_hero.lede` on Atlanta: "… in Lilburn, GA"; `location_details.ctaHeading` "… the US + Canada") becomes literal text. Default: accept (not phone/NAP-block duplication).
3. **Expose post hero image fields?** Default: no (D11). Exposing them needs Zod `heroImage`/`updatedDate` to accept `null` without coercing.
4. **Tag drift:** the autogen pipeline writes tags without updating `post-tags.json`. Default: accept; stored values still show, only the dropdown misses them.
5. **Photos editors can add?** Default: yes (array data file). A new photo needs a unique `id`; nothing renders it until a page selects it.
6. **Category-dependent hero styles** — changing a service's `category` changes its hero flavour, menu group and closer. Default: editable.

## Contract for chunks 2–5

Every key listed must be present in every file/item of that shape (structures rule 1), even
if empty. Values come from the current TS/`.astro` source verbatim (strip `<br/>`, `&nbsp;`,
`<span class="sc">`; keep real em dashes and curly quotes). Accent spans in D6 fields become
`<span class="accent">…</span>`. Booleans and selects below must each drive a conditional
render. Components must resolve defaults in the body (`||`/`??`), never by destructuring
defaults — content fields arrive as `null`.

### Chunk 2 — data files (`src/data/`, JSON)

| File | `data_config` key | Shape (exact keys) | Source |
| --- | --- | --- | --- |
| `site.json` | `site` | `{ name, legalName, tagline, subline, trustLine, foundingYear (number), phone, phoneE164, email, address: { street, locality, region, postal, country }, areaServed: ["US","CA"], hours: { open, close, days: [] }, socials: [{ platform, url }], defaultOgImage }` | `SITE` minus `url`. `site.ts` keeps `url` in code and spreads the JSON (cast for `as const` literal types). |
| `navigation.json` | `navigation` | `{ services: { label, overviewLabel, cta: { eyebrow, line, label, href } }, industries: { label, overviewLabel, groupLabel, cta: { eyebrow, line, label, href } }, company: { label, href, overviewLabel, groupLabel, links: [{ title, href, blurb }], cta: { eyebrow, line } }, blog: { label } }` | `nav.ts` literals. `industries.cta.line` = "Tell us the freight and we'll build the lane." — `nav.ts` keeps prepending `SITE.tagline`. `company.cta` label/href stay `SITE.phone`/`tel:`. Ids/hrefs of services/industries/blog sections stay in code. |
| `footer.json` | `footer` | `{ trailerHeading, facilityHeading, companyHeading, companyLinks: [{ label, href }], authorityNote, legalLinks: [{ label, href }] }` | `Footer.astro` literals; `authorityNote` = the placeholder copy (plain text). |
| `layouts.json` | `layouts` | `{ service: { facilityFacts: [{ value, label }], howEyebrow, howHeading, faqEyebrow, faqHeading, relatedEyebrow, industriesEyebrow, industriesHeading, closers: { trailer: { title, body }, facility: { title, body }, managed: { title, body } } }, industry: { eyebrow, servicesHeading, howEyebrow, howHeading, closer: { title, body } } }` | `ServicePillarLayout` (CLOSERS, spec-strip facts "1995/On the dock since", "ATL/Home facility", "US + CA/Coverage", "1/Call to place it", fixed headings) and `IndustryLayout` (eyebrow, "The modes this industry actually buys.", how heading, final CTA). |
| `process.json` | `process` | `{ steps: [{ title, body }] }` (exactly 3) | `HowItWorksFlow.astro` `steps` (ids stay index-derived in code). |
| `testimonials.json` | `testimonials` | top-level array `[{ id, body, author, role, company }]` | `Testimonials.astro` quotes; ids `waite`, `villalobos`, `cabello`. |
| `photos.json` | `photos` | top-level array `[{ id, name, src, alt, credit, focus }]`; `src` = `/src/assets/photos/<file>.jpg`; `focus` ∈ center/left/right/bottom | `photos.ts` PHOTOS (24 keys; `credit` as the full string, e.g. "Zetong Li · Unsplash"). `photos.ts` keeps its exports and resolves `src` via `import.meta.glob("/src/assets/photos/*", { eager: true })`. |
| `post-tags.json` | `post_tags` | top-level array of strings | sorted unique tags from the 40 posts (44). |
| `post-categories.json` | `post_categories` | top-level array of strings | the 10 categories in use. |

No comments in any data file (CloudCannon reserialises them).

### Chunk 3 — `services` collection

- Files: `src/content/services/<slug>.md`, 12 slugs exactly as today, front matter only (no body), **no `_schema`**.
- Keys: `title, order, category, blurb, equityLine, schemaServiceType, pageTitle, description, animation, relatedSlugs, faqs, content_blocks`.
  `order` 1–12 = current `SERVICES` order. `pageTitle`/`description`/`relatedSlugs` from each route file. `faqs: [{ q, a }]`. `animation` = the hero-art component name each route slots (`DryVanLTL`, `HotshotDash`, … not only the ones in `services.ts`). Optional strings present as bare keys (Zod `.nullish()`).
- `content_blocks` items (`_type` → keys):
  - `service_text`: `eyebrow, heading, lede, bullets[]`
  - `cargo_grid`: `eyebrow, heading, lede, items[]`
  - `feature_grid`: `eyebrow, heading, lede, items[{ title, body }]` (the `svc-grid` and transloading `modes-grid` sections)
  - `cost_compare`: `eyebrow, heading, lede (markdown, keeps **bold**), illustrativeNote, standard{ title, titleNote, rows[{ label, value }], totalLabel, totalValue }, ours{ same }, footnote` (flatbed-ltl)
- Block components live in `src/components/service-blocks/` beside the structure files. URL check: `/services/<slug>/` ↔ `services/<slug>/index.html`.

### Chunk 4 — `industries` collection

- Files: `src/content/industries/<slug>.md`, 4 slugs, front matter only, no `_schema`.
- Keys: `title, order, blurb, serviceSlugs[], equityLine, heroLede, buyer, cargoExamples[], challenges[{ challenge, answer }], challengesSection{ eyebrow, heading, lede }, cargoSection{ eyebrow, heading, lede }, whySection{ eyebrow, heading, lede }, animation, pageTitle, description`.
  `whySection.lede` replaces top-level `whyComet` (the builder maps it back to `IndustryItem.whyComet`). Section headings from each route file.

### Chunk 5 — `pages` collection

- Files (`src/content/pages/`): `index.md`, `why-comet.md`, `carriers.md`, `contact.md`, `get-a-quote.md`, `locations/atlanta.md`, `services.md`, `industries.md`, `blog.md` — all `_schema: page_builder` with keys `_schema, title, description, content_blocks`. `privacy.md`, `terms.md` — default schema, **no `_schema`**, keys `title, description, eyebrow, notice, showContact` + Markdown body.
- `title` values keep today's strings (`seo.ts` appends "| Comet National" only when absent; home = "Comet National — We ship anything to anywhere.").
- Zod: `z.union([pageBuilderSchema, defaultPageSchema])`, page builder first (distinct required `content_blocks`); `content_blocks` = `z.discriminatedUnion("_type", …)`.
- Page blocks (`_type` → keys); components co-located in `src/components/sections/`:
  - `home_hero`: `eyebrow, title (html), lede (html), showPhone, specsLabel, specs[]`
  - `photo_band`: `photo, eyebrow, caption, priority`
  - `trust_strip`: `clients[]` (trust line from `site.json`)
  - `mode_selector`: `eyebrow, heading, sub`
  - `comet_difference`: `eyebrow, heading, cards[{ eyebrow, title, body, linkLabel, linkHref }]` (home + why-comet; link renders only when `linkLabel` set)
  - `industries_band`: `eyebrow, heading, sub`
  - `how_it_works`: `eyebrow, heading (html), sub`
  - `coverage_map`: `eyebrow, heading, lede, stats[{ value, label }]`
  - `stat_band`: `eyebrow, stats[{ label, value, source, format, suffix }]` — `source` ∈ fixed / years_in_business / service_count; `format` ∈ none / plus / k (`none` → no format)
  - `quote_cta`: `variant (dark|light|compact), eyebrow, heading (html), body, showPhone` (home = dark, why-comet = light, hubs = compact)
  - `testimonials`: `eyebrow, heading, testimonials[] (ids)` — not placed on any page (Q4)
  - `page_hero`: `eyebrow, title (html), lede, photo, tone (light|dark), watermark, actions (none|quote_phone|call_email), visual (none|answer_relay), ticker, breadcrumbs, postCount, facts[{ value, label }]`
  - `origin_story`: `eyebrow, heading, body (markdown), stats[{ value, label }]`
  - `mission_vision`: `eyebrow, heading, items[{ label, statement, subtext, accent }]`
  - `numbered_cards`: `variant (grid|list), eyebrow, heading, items[{ title, body }]` (why-comet values = grid, carriers reasons = list)
  - `checklist_panel`: `eyebrow, heading, textBeforeEmail, textAfterEmail, items[]` (carriers setup)
  - `contact_details`: `callEyebrow, callNote, emailEyebrow, emailNote, facilityEyebrow, facilityNote, ctaEyebrow, ctaHeading`
  - `quote_form`: `phoneEyebrow, hours[], bulletsEyebrow, bullets[]` (QuoteForm fields stay developer-owned)
  - `location_details`: `facilityEyebrow, hours[], servicesEyebrow, servicesNote, ctaEyebrow, ctaHeading, ctaBody`
  - `service_listing`: `trailerHeading, facilityHeading, managedHeading`
  - `industry_listing`: no keys besides `_type`
  - `post_list`: `emptyMessage`
  - `rich_text`: `eyebrow, heading, body (markdown)` — for editor-made pages
- Catch-all `src/pages/[...slug].astro` (Q2): `export const prerender = true` on line 1; `getStaticPaths` must skip ids that have a dedicated route (all 11 above) to avoid route collisions; renders `page_builder` via the block dispatcher and `default` via the same text-page template privacy/terms use; OG-card fallback for new pages; passes `prerender:verify` and `sitemap:verify`.
- `new_preview_url: /` requires the home route to render through the **same** `BaseLayout` + block dispatcher as the catch-all.
- Carriers/contact/atlanta heroes currently share one `<section>` with their cards; splitting into blocks is accepted with small spacing diffs (page-building.md § CSS class overrides).

## Phase handoff readiness — "2. Configuration"

Met for everything that can exist before content: config, build settings, schemas,
structures, README, validation, URL patterns checked against the current build.
Outstanding by design (later chunks): the content and data files the collections and
`data.*` selects point at, `_schema` values in files, field completeness and conditional
renders — each listed in the contract above.

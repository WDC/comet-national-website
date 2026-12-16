# Phase 4 — Visual editing

Later chunks append their sections below (chunk 8: services + industries; chunk 9:
pages blocks + blog posts). The census at the end covers every key page; chunk 7
implemented the shared rows, chunks 8–9 own the rest and update their rows.

## Shared (chunk 7)

Scope: plan.md chunk 7 — editable-regions install and integration, component
registration plumbing, editor-only gating, load-time patches, `Caps`, the quote-form
guard, header and footer `@data` regions. No service/industry/page block or blog
layout regions.

### Files

| File | Change |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | `@cloudcannon/editable-regions` **0.0.25** (exact pin — 0.0.x). `pnpm add`; lockfile additions only (8 packages: the library, `visual-editor-api`, `configuration-types`, `esbuild@0.28.2` + platform binaries, `zod@4`, `fastest-levenshtein`). All optional peers stay uninstalled. `npx pnpm@11.0.8 install --frozen-lockfile` passes. `pnpm-workspace.yaml` unchanged: the only new build script is `esbuild`'s postinstall, already `allowBuilds: esbuild: true` |
| `astro.config.mjs` | `editableRegions()` added as the **last** integration (after `sitemapAlias()`, which stays directly after `sitemap()`) |
| `src/lib/editor-build.ts` | New. `editorBuild` (= `PUBLIC_EDITOR_BUILD === "true"`, build-time constant) and `inEditor()` (`editorBuild && window.inEditorMode`) |
| `src/cloudcannon/editable.ts` | New. `edit(value)` — the value on the editor build, `undefined` (attribute dropped) on production; `dataPath()` / `filePath()` path builders |
| `src/cloudcannon/EditableText.astro`, `EditableComponent.astro` | New. `<editable-text>` / `<editable-component>` hosts on the editor build; just `<slot />` on production |
| `src/cloudcannon/componentMap.ts`, `registerComponents.ts` | New. `astroComponents` map (empty — chunks 8/9 fill it) and the registration loop over it; `registerComponents.ts` carries commented-out examples (spreading a block map, a standalone `registerAstroComponent` + `<EditableComponent>` call site, framework note) |
| `src/cloudcannon/editor.css`, `EditorHead.astro` | New. Visual Editor CSS overrides, inlined in `<head>` on the editor build only (`?raw` import) |
| `src/layouts/BaseLayout.astro` | `<EditorHead />`; the existing script imports `../cloudcannon/registerComponents` behind `editorBuild && window.inEditorMode` |
| `src/components/layout/BaseHead.astro` | Editor build: the inline head script skips the `html.js` flag when `window.inEditorMode` |
| `src/lib/motion.ts` | `bootMotion()` in the editor: mark every `[data-reveal]` visible, then return (no observers, marquee cloning, tilt, parallax, reading progress) |
| `src/lib/gsapMotion.ts` | `reducedMotion()` is also true in the editor, so every GSAP scene (and `networkCycle`) paints its static end state |
| `src/components/ui/Caps.astro` | Optional `prop` → the `Caps` element becomes a text region (editor build) |
| `src/components/ui/QuoteForm.astro` | Editor build: no `action`/`method` on the form; submit shows a notice and never fetches |
| `src/lib/nav.ts` | Editor paths on the nav model (`source`, `labelSource`, `itemsSource`, item `source`), `cta.lead` (tagline split from the line), `navItemProp()` |
| `src/components/layout/Header.astro`, `MegaMenu.astro`, `Footer.astro` | Region attributes (header/footer census rows below) |

The setup script (`cloudcannon-visual-editing/scripts/setup-editable-regions-astro.sh`) was
read and its three steps done by hand: it uses BSD `sed -i ''` (fails on GNU sed) and
inserts `editableRegions()` at the **start** of the integrations array, against the plan's
placement.

### How editor-only gating works (the contract chunks 8–9 follow)

- **One flag.** `editorBuild` from `@lib/editor-build` is `import.meta.env.PUBLIC_EDITOR_BUILD === "true"`. CloudCannon sets it; Vercel never does. Vite inlines it, so production bundles drop every `if (editorBuild …)` branch.
- **Region attributes are editor-build only.** Write the skill's attributes with each value wrapped in `edit()`:
  `<h2 data-editable={edit("text")} data-prop={edit("heading")}>`. `edit()` returns `undefined` on production and Astro drops the attribute, so production HTML is byte-identical. Optional fields: `data-editable={edit(field && "text")}` alongside the usual guard.
- **MUST NOT spread attribute objects** (`{...attrs}`) onto elements of a component with a scoped `<style>`: Astro then adds an `astro-<hash>` class to that element in **every** build (seen in the first attempt; it changed 68 production pages).
- **Wrapper hosts** — `<EditableText prop=…>` for text without its own element; `<EditableComponent name=… prop=… literals={{…}}>` for the standalone-wrapper rule. Both render only `<slot />` on production. A `<template>` blueprint goes in `{editorBuild && (<template>…</template>)}`, written directly after the `))}` of the loop (any whitespace between the two expressions is emitted on production).
- **Components the editor re-renders** go in `astroComponents` (`src/cloudcannon/componentMap.ts`); `registerComponents.ts` registers every entry. The dynamic import sits in BaseLayout behind `editorBuild && window.inEditorMode`, so production never emits the chunk and the CloudCannon preview outside the editor never loads it.
- **ENV_CLIENT** (the integration's define) is available in `.astro` templates on both builds (`false` server-side, `true` in the editor re-render bundle) — use it, bare, to skip build-only work in a registered component.
- **Grep for regions in the editor build**, not production: `PUBLIC_EDITOR_BUILD=true pnpm build`, then count `data-editable=` plus `<editable-text` in `.vercel/output/static`.

### Load-time patches

Audit § Load-time behaviour, each pattern:

| Pattern | Files | In the Visual Editor |
| --- | --- | --- |
| `[data-reveal]` fade/rise (`.reveal`, `.reveal-stagger`, `.reveal-left/right/scale`, `.watermark`) | `motion.ts`, `motion.css`, `flourish.css` | Every hidden start state is gated on `html.js`; the inline head script skips `js` when `window.inEditorMode` (set before the first head script). `bootMotion()` marks `[data-reveal]` visible. `editor.css` overrides the hidden states under `html body.cms-editor-active` (outranks `html.js …`) in case `js` is present — covers initial HTML and re-rendered nodes |
| Section accent bar (`.section-bar::before`, width 0 until `.is-visible`) | `motion.css` | `editor.css` draws it full width |
| GSAP scenes (22 components) + hero network cycle | `gsapMotion.ts`, `networkCycle.ts` | `reducedMotion()` → true: each scene runs its `reduced` painter (static end state, no ScrollTrigger, no loops). Ships/calls the reduced-motion media query hides (`.hn-ship`, `.relay-call`, `.relay-ship`) are hidden by `editor.css` |
| Count-up (`StatCountUp`) | `StatCountUp.astro` | Reduced painter writes the final value from `data-count` (same number the build rendered); no tween rewrites `textContent` |
| Tickers (`[data-marquee]`: trust strip, managed-service hero, page-hero ticker) | `motion.ts`, `flourish.css` | `enhanceMarquees` doesn't run (no track cloning — the trust-strip clients are an array chunk 9 will wire); `editor.css` stops the animation and drops the edge mask → a static wrapped row |
| Trust-strip pulse dot (CSS loop) | `TrustStrip.astro` | `editor.css`: no animation, full opacity |
| Route-rule travelling dot | `flourish.css` | `editor.css`: no animation |
| Tilt / parallax / reading progress | `motion.ts`, `flourish.css` | Not started; tilt/parallax transforms are `html.js`-gated |
| Mega-menu (hover-open panels) | `Header.astro` | Left as is: opens on hover, closes on leave. Regions inside work while the pointer is over the panel (Open question 3) |
| Click handlers around text regions (drawer section labels inside `<button data-accordion-toggle>`, drawer items inside `<a>`, touch-mode mega-menu triggers) | `Header.astro` | Editor build only: a capture-phase `click` listener sets `editClick` when `inEditorMode` and the target is inside `[data-editable="text"]`/`<editable-text>`; the accordion, drawer close-on-link and touch-menu handlers return early on `editorBuild && editClick`. So clicking a region edits it without toggling the accordion or closing the drawer; clicking the chevron/elsewhere still works. A flag rather than an `(e)` parameter, because the extra parameter changed the minifier's variable names in production |

Checked in a browser against the editor build with `window.inEditorMode = true` and
`body.cms-editor-active` injected (Playwright): no `html.js`, 0 reveal elements below
opacity 1 on `/`, `/get-a-quote`, `/services/dry-van-ltl` (the only one on the quote page
is the honeypot input, hidden on purpose), no marquee cloned, registration chunk loaded
once with no console errors, quote submit shows the notice and sends no request. Outside
editor mode (CloudCannon preview) the same build animates normally and never loads the
registration chunk.

Drawer click-test (Playwright, editor build, 390 × 844, same injection; a capture
listener stands in for the runtime's `preventDefault` on links): open the drawer, click
the first section-label region, open a panel by its chevron, click an item's title
region — the drawer stays open (`hidden` absent, toggle `aria-expanded="true"`) and the
accordion state is unchanged by both region clicks. The same steps without
`inEditorMode` toggle the accordion and close the drawer (control).

### `Caps` inside editable text

`Caps` renders acronyms as `<span class="sc">` via `set:html`. A text region's editor
**does not read `innerHTML`** — on mount it loads the stored value (`editor.setContent(value)`,
checked in `editable-regions/dist/nodes/editable-text.js`), so the small-caps markup never
reaches the saved value. So `<Caps text={x} prop="path" />` makes the `Caps` element itself
the region host (editor build). While mounted, the region shows the plain value (acronyms at
full size) until the next build — cosmetic, editor only. Use it for `text`/`textarea`
fields (`data-type` span). Inside a **registered** component the re-render re-applies small
caps, so no extra work there.

Not for: values that also feed `<title>`, meta, `aria-label` or JSON-LD (Caps' own rule),
and markdown/HTML fields (`inlineMarkdown`, `accentHtml`, `blockMarkdown` output) — those
need `data-type="text"`/`"block"` on a host that renders the field's own HTML, or a
registered component (chunks 8–9).

### Quote form

`QuoteForm` (rendered by the `quote_form` block on `/get-a-quote`): on the editor build the
`<form>` has no `action`/`method` (a no-JS submit can't POST anywhere), and the submit handler
returns before validation and `fetch`, showing "Preview only: quote requests are sent from
the live site, not from CloudCannon. Nothing was sent." (`.quote-form__status.is-preview`,
styled in `editor.css`). This applies in the Visual Editor and on the CloudCannon preview
URL alike — neither can reach `/api/quote` (SSR, Vercel only), so the guard is `editorBuild`,
not `window.inEditorMode`. Turnstile and the Google tag render only with their `PUBLIC_*`
keys, which CloudCannon doesn't set. Production unchanged (same HTML, same JS).

### Header and footer regions

All primitive regions bound to data files — no registered component (see D7-5).

**Header** (`Header.astro` + `MegaMenu.astro`; desktop bar, mega panels, mobile drawer):

| Element | Binding |
| --- | --- |
| Top-level labels (bar + drawer) | `@data[navigation].<services\|industries\|company\|blog>.label` (`<editable-text>` beside the chevron; the drawer's existing `<span>`) |
| Phone (bar + drawer) | `@data[site].phone` on the existing `<span>` |
| Group labels | `@data[navigation].industries.groupLabel`, `.company.groupLabel`. Services group labels are the category names from `services.ts` (`SERVICE_CATEGORY_LABEL`) — code, not editable (Open question 2) |
| Services / Industries items | `@file[/src/content/services/<slug>.md].title` / `.blurb` and `@file[/src/content/industries/<slug>.md].title` / `.blurb` on the `Caps` elements — edits write the entry files |
| Company items | array `@data[navigation].company.links` on the `<ul>`; `<li>` array-items; relative `title`, `blurb` (Caps) |
| CTA eyebrow / line / button | `@data[navigation].<id>.cta.eyebrow`, `.cta.line`, `.cta.label`. Industries line = `@data[site].tagline` + `@data[navigation].industries.cta.line` (two regions; `nav.ts` now keeps them as `cta.lead` + `cta.line`). Company button = the phone number: no region (edit `phone` in Site settings) |
| Overview link | `@data[navigation].<id>.overviewLabel` |

**Footer** (`Footer.astro`):

| Element | Binding |
| --- | --- |
| Trust line | `@data[site].trustLine` |
| Address | `@data[site].address.street`, `.locality`, `.region`, `.postal` (three `<editable-text>` on line 2) |
| Phone / email links | `@data[site].phone`, `@data[site].email` |
| Column headings | `@data[footer].trailerHeading`, `.facilityHeading`, `.companyHeading` |
| Service links | `@file[/src/content/services/<slug>.md].title` (Caps) |
| Company links | array `@data[footer].companyLinks`, relative `label` |
| Authority statement | `@data[footer].authorityNote` (`<editable-text>`; PLACEHOLDER tag and bold reminder stay developer chrome, C2-4) |
| Copyright | `@data[site].legalName` (`<editable-text>`); year computed |
| Legal links | array `@data[footer].legalLinks`, relative `label` |
| Social links | array `@data[site].socials`, relative `platform`; `<template>` blueprint so an emptied list can be refilled |

Every bound key has an explicit input: `file_config` for `site`/`navigation`/`footer` and
their structures (`address`, `social_links`, `nav_services`, `nav_industries`, `nav_company`,
`nav_blog`, `nav_cta`, `nav_links`, `footer_links`), and the services/industries collection
`_inputs` (`title` text, `blurb` textarea). All are strings → text regions take them.

Hrefs (`navigation.*.cta.href`, `company.links[].href`, `footer.*Links[].href`,
`site.socials[].url`, `phoneE164`) are sidebar fields — they appear after the next build.
New array items clone the first item's markup (lists always have items) or, for socials,
the blueprint.

### Verification

| Check | Result |
| --- | --- |
| `pnpm check` | 0 errors, 0 warnings, 4 hints (pre-existing) |
| `pnpm prerender:verify` | 30/30 |
| `rm -rf dist .vercel .astro && pnpm build` | pass |
| `pnpm sitemap:verify` | 67/67 |
| `npx @cloudcannon/cli validate .` | pass (29 files) |
| `npx pnpm@11.0.8 install --frozen-lockfile` | pass |
| Production output vs the pre-chunk build (HEAD + package only) | **byte-identical** — every file in `.vercel/output/static`, `_astro/` included (`diff -r` empty) |
| Production `_astro` / HTML grep for `cc_components`, `registerAstroComponent`, `editable-regions`, `inEditorMode`, `cms-editor-active`, `data-editable`, `editable-text` | 0 hits |
| Screenshots 1280px vs `baseline/static` (verify6 `shot.cjs`) | `/`, `/get-a-quote`, `/services/dry-van-ltl` **0.000 %**, heights identical |
| Editor build (`PUBLIC_EDITOR_BUILD=true`) | pass; `registerComponents.*.js` present (74,438 B, 20,780 B gzip — loaded only in the Visual Editor); +79 KB JS total vs production (that chunk, a 1 KB `editor-build` chunk, BaseLayout script now a file); CSS identical |
| Editor build regions, per page | **165** = header 119 (93 `text`, 2 `array`, 8 `array-item`, 16 `<editable-text>`) + footer 46 (25 `text`, 3 `array`, 9 `array-item`, 9 `<editable-text>`); 68 pages × 165 = 11,220. Every `@file[…]` path exists |

The tree was rebuilt as a normal production build at the end.

### Decisions and why

- **D7-1 — Everything editor-only is gated on `editorBuild`, attributes included.** Production stays on Vercel and must not change; with the build-time flag, Vite/Rollup remove each branch and Astro drops `undefined` attributes, which made the production output byte-identical — a stronger proof than screenshots. The cost is the `edit()` idiom in templates (the skill writes attributes unconditionally). The integration itself stays registered on both builds: it adds no page script and left production byte-identical when added alone.
- **D7-2 — `edit()` per attribute, not an attribute-object spread.** Spreads make Astro add `astro-<hash>` classes in production (D7-1 would fail).
- **D7-3 — No `js` flag in the Visual Editor** rather than overriding every hidden state: every reveal/watermark/tilt/parallax/marquee hidden state is already gated on `html.js` (the no-JS fallback), so this one line shows the site's designed static state. `editor.css` overrides remain as the backstop.
- **D7-4 — GSAP via `reducedMotion()`.** All 22 scenes already paint a legible static end state for reduced motion; reusing it is one line, keeps the scenes' DOM stable for the editor, and stops count-ups/loops.
- **D7-5 — Header and footer use primitive regions, not registered components.** Both read their data at module scope (`NAV_ITEMS`, `footer.json`, `SITE`), and `Header` reads `Astro.url` (not shimmed in a re-render). Every visible string is a direct field value except the Industries CTA line (split into two regions instead) and the Caps-rendered titles (§ `Caps` inside editable text). Registering them would need a props refactor for no visible gain; sidebar-only href changes show after a build.
- **D7-6 — Mega-menu service/industry items bind to the entry files (`@file`).** They are the entries' own `title`/`blurb`; the skill's cross-collection rule. The same values are edited on the service/industry pages (chunk 8).
- **D7-7 — Quote form guard keys on `editorBuild`, not `inEditorMode`.** The CloudCannon preview URL (outside the editor) can't reach `/api/quote` either.
- **D7-8 — `componentMap.ts` holds a single `astroComponents` map that spreads the existing dispatcher maps** (when chunks 8/9 add them) instead of moving them: `PageBlocks`/`ServiceBlocks` and their type-checked maps (`sections/index.ts`, `service-blocks/index.ts`) stay the one place each `_type` maps to a component. Empty in chunk 7 so no unchecked component enters the editor bundle.
- **D7-9 — Exact version pin** `0.0.25`: 0.0.x releases can change behaviour.

### Open questions (default taken)

1. **Hardcoded shared labels** — header "Get a Quote" button, mobile "Get a Quote", sticky call bar "Call us" / "Get a Quote", Logo lockup ("Comet National", "Est. 1995 · Atlanta, GA"). Default: stay code (C2-9 already keeps the shared "Get a Quote" CTAs in code; the logo is brand artwork). Alternative: `navigation.quoteLabel` etc. (config + data change).
2. **Services menu group labels** ("By trailer", "By facility", "Managed") come from `SERVICE_CATEGORY_LABEL` in `services.ts`. Default: code (they are category names, also used on hubs). Alternative: move to `navigation.json`.
3. **Mega-menu regions need hover** — the desktop panel closes when the pointer leaves it. Default: accept (regions work while the panel is open). At narrow widths the mobile drawer is the easier place to edit nav text: clicking a region there no longer toggles its accordion or closes the drawer (§ Load-time patches, click handlers). Alternative: keep desktop panels open on click in the editor.
4. **Phone edited inline without `phoneE164`** — the visible number can be changed in the header/footer while the dial link keeps the old number until `phoneE164` is changed in Site settings (its input comment says so). Default: accept.
5. **`package-lock.json`** (stray, audit Q5) is not updated with the new dependency. Default: leave (CloudCannon and Vercel install with pnpm).

### What chunks 8 and 9 must do (shared contract)

Both chunks:
- Use `edit()` / `EditableText` / `EditableComponent` / `Caps prop` — never unconditional attributes, never attribute spreads. Prove production stays byte-identical: build before and after (`diff -r` of `.vercel/output/static`).
- Add each re-renderable component to `astroComponents` in `src/cloudcannon/componentMap.ts` — spread the existing maps, keys = `_type` exactly. Before adding one, grep it and everything it renders for `Astro.` reads beyond `props`/`slots`/`request` (none in the section/service blocks today; `Header`, `BaseHead`, `BaseLayout` read `Astro.url` and must not be registered), for `.svg` component imports (none today), and guard every optional field / `image?.src`.
- Page-builder wrappers: `data-editable={edit("array")} data-prop={edit("content_blocks")} data-component-key={edit("_type")}` on the container and `data-editable={edit("array-item")} data-component={edit(block._type)}` on each block's own wrapper — in the route/view template that owns the loop (`PageBlocks.astro`, `ServiceBlocks.astro`), not inside the block. The skill wants the array-item in the page template; here the dispatchers are that loop.
- Re-render inputs: registered blocks get only their block data plus `data-literal-*`. The per-page `look` (C3-4, C5-1) and `headingWidth` (C4-2) must be passed as `data-literal-look` / `data-literal-headingwidth` on the array-item (keys lowercase) or accepted as a preview-only difference (C3 OQ4, C4 OQ3).
- Inside registered blocks, no hidden start state needs a patch (`html.js` is absent in the editor, D7-3); GSAP scenes inside re-rendered markup do **not** re-run (diffed-in scripts are inert) — keep hero-art scenes outside re-rendered regions, or accept their blank re-render state in the editor.
- Check `<template>` blueprints for arrays that can be empty (`clients`, `stats`, `items`, `bullets`, `faqs`), using `:nth-of-type` if a selector counts children; and add `.cms-editor-active` min-size CSS for empty containers to `src/cloudcannon/editor.css`.
- Fill in their census rows below and run the completeness checklist + pre-handoff sweep against the **editor** build.

Chunk 8 (services + industries):
- `ServicePillarLayout` hero (title, equityLine, blurb via Caps; category-dependent flavour → component or sidebar), FAQs (`faqs` array: `q`, `a`), related (`relatedSlugs` select → registered lookup component), industries-that-buy (derived), closer and fixed headings (`@data[layouts].service.*`), spec strip (`@data[layouts].service.facilityFacts` array), How it works (`@data[process].steps`, inside `HowItWorksFlow` — a GSAP scene; bind text by index or accept sidebar), service-blocks array (`content_blocks`, 4 types).
- `IndustryLayout` / `IndustryPage`: hero (`title`, `equityLine`, `heroLede`, `buyer`), three section intros (`challengesSection.*`, `cargoSection.*`, `whySection.*`), `challenges` array, `cargoExamples` primitive array (`data-prop=""` items), services route card (from `serviceSlugs` → lookup), closer/headings (`@data[layouts].industry.*`).
- Hero-art animation scenes are presentational (`animation` hidden) — no regions.

Chunk 9 (pages + posts):
- All 23 page blocks (`content_blocks` on `PageBlocks.astro`; inset blocks rendered inside `PageHero` stay items of the same flat array — wrap without adding siblings, C5 OQ4), photo pickers (`photo` is a key into `photos.json`, so a select, not an image region), `stat_band` values (count-up already static in the editor), `trust_strip.clients` (primitive array), `testimonials`, `post_list`/`service_listing`/`industry_listing` (derived → sidebar/`@file`).
- `TextPage` (privacy/terms): `@content` on the body wrapper; `eyebrow`, `notice`, `title`.
- `BlogPostLayout`: `@content` around `<slot />` (`.post-body`), `title`/`summary` via `Caps prop`, author/date/tags (date formatted → sidebar). The post CTA ("Have a load like this?", "Tell us about the freight.", body) is hardcoded in the layout — needs a data-file home (e.g. a `post` group in `layouts.json`: config + data change) or a recorded exception. Related posts are other entries (`@file` or sidebar).
- `/get-a-quote`: the form fields stay developer-owned; the guard is done (above).

## Section census

Treatments per [visual-editing.md § Section census](../../.claude/skills/cloudcannon-visual-editing/visual-editing.md#section-census). "Status" says who implements the row. Block rows apply on every page that places the block.

### Shared UI (all pages) — chunk 7, implemented

| Page | Section | Treatment | Binding plan | Data completeness | Justification |
| --- | --- | --- | --- | --- | --- |
| All | Header bar labels | data-file | `@data[navigation].<id>.label` | All in `navigation.json` | — |
| All | Header phone | data-file | `@data[site].phone` | `site.json`; dial link from `phoneE164` (sidebar) | — |
| All | Header "Get a Quote" button, logo lockup | none (code) | — | Hardcoded label; brand artwork | Shared CTA label kept in code (C2-9); logo is artwork — Open question 1 |
| All | Mega menu — Services groups | combined (`@file`) | items `@file[/src/content/services/<slug>.md].title/.blurb` | Group labels from `SERVICE_CATEGORY_LABEL` (code) | Group labels: Open question 2 |
| All | Mega menu — Industries group | data-file + `@file` | `@data[navigation].industries.groupLabel`; items `@file[/src/content/industries/<slug>.md].title/.blurb` | Complete | — |
| All | Mega menu — Company group | data-file + array | `@data[navigation].company.links` (array); relative `title`, `blurb`; `@data[navigation].company.groupLabel` | Complete (href sidebar) | — |
| All | Mega menu CTAs | data-file | `@data[navigation].<id>.cta.eyebrow/.line/.label`; industries lead `@data[site].tagline` | Company button = phone (Site settings) | — |
| All | Mega menu / drawer overview links | data-file | `@data[navigation].<id>.overviewLabel` | Complete | — |
| All | Mobile drawer | data-file + array + `@file` | Same paths as the mega menu | Complete | — |
| All | Sticky mobile call bar | none (code) | — | "Call us", "Get a Quote" hardcoded; phone link from `site.json` | Shared CTA labels kept in code (C2-9) — Open question 1 |
| All | Footer brand (trust line, address, phone, email) | data-file | `@data[site].trustLine`, `.address.street/.locality/.region/.postal`, `.phone`, `.email` | Complete | — |
| All | Footer service columns | data-file + `@file` | headings `@data[footer].trailerHeading/.facilityHeading`; links `@file[…services/<slug>.md].title` | Complete | — |
| All | Footer company column | data-file + array | `@data[footer].companyHeading`; `@data[footer].companyLinks` array, relative `label` | Complete (href sidebar) | — |
| All | Footer authority note | data-file | `@data[footer].authorityNote` | PLACEHOLDER tag is developer chrome (C2-4) | — |
| All | Footer base (copyright, legal links, socials) | data-file + array | `@data[site].legalName`; `@data[footer].legalLinks` array (`label`); `@data[site].socials` array (`platform`, `<template>`) | Year computed | — |
| `/get-a-quote` | Quote form behaviour | external | Editor build never posts; notice instead | Form fields developer-owned (audit) | Backend is Vercel SSR (`/api/quote`) |

### Services, industries — chunk 8, implemented (final bindings: § Services + industries (chunk 8))

| Page | Section | Treatment | Binding plan | Data completeness | Justification |
| --- | --- | --- | --- | --- | --- |
| `/services/*` (12) | Hero (3 flavours by `category`) | component + text | `<EditableComponent>` around the hero or text regions on `title`, `equityLine`, `blurb` (Caps) | Eyebrow `Service · {categoryLabel}` computed (C2-9); breadcrumbs derived | — |
| `/services/*` | Hero art scene | none | — | `animation` hidden, presentational | GSAP scene, no copy |
| `/services/*` | Facility spec strip | data-file + array | `@data[layouts].service.facilityFacts` | Complete | — |
| `/services/*` | Body blocks | array (page builder) | `content_blocks`, `data-component-key="_type"`; 4 registered service blocks with nested text/array regions | `look` from route (pass as literal) | — |
| `/services/*` | How it works | data-file | `@data[layouts].service.howEyebrow/.howHeading`; steps `@data[process].steps` | Step icons index-derived | — |
| `/services/*` | FAQ | array | `faqs` (`q`, `a`); headings `@data[layouts].service.faqEyebrow/.faqHeading` | Complete | — |
| `/services/*` | Related services | select → component | `relatedSlugs` via a registered lookup component | Titles/blurbs from other entries | — |
| `/services/*` | Industries that buy it | derived | headings `@data[layouts].service.industriesEyebrow/.industriesHeading`; items derived from industries `serviceSlugs` | Items edited on industries | — |
| `/services/*` | Closer CTA | data-file | `@data[layouts].service.closers.<category>.title/.body` | Phone from `site.json` | — |
| `/industries/*` (4) | Hero | text / component | `title`, `equityLine`, `heroLede`, `buyer` | Monogram `title.charAt(0)` computed | — |
| `/industries/*` | Services route card | select → component | `serviceSlugs` lookup; `@data[layouts].industry.servicesHeading` | Eyebrow "Services we recombine for {industry}" computed (C2-9) | — |
| `/industries/*` | Challenges / cargo / why sections | text + array | `challengesSection.*`, `challenges` (`challenge`, `answer`), `cargoSection.*`, `cargoExamples` (`data-prop=""`), `whySection.*` | `headingWidth` from route | — |
| `/industries/*` | How it works, closer | data-file | `@data[layouts].industry.*`, `@data[process].steps` | Complete | — |

### Pages, posts — chunk 9, implemented (final bindings: § Pages + posts (chunk 9))

| Page | Section | Treatment | Binding plan | Data completeness | Justification |
| --- | --- | --- | --- | --- | --- |
| All page-builder pages (`/`, `/why-comet`, `/carriers`, `/contact`, `/get-a-quote`, `/locations/atlanta`, `/services`, `/industries`, `/blog`, editor-made pages) | Block list | array (page builder) | `content_blocks` on `PageBlocks.astro`, `data-component-key="_type"`, `data-component={_type}` per block; 23 blocks registered | Inset blocks render inside `page_hero` (C5-2) | — |
| Page-builder pages | `home_hero` block | combined | `eyebrow`, `title`/`lede` (html → `data-type="text"`), `specsLabel`, `specs` (primitive array) | `showPhone` sidebar; phone from site | — |
| Page-builder pages | `page_hero` block | combined | `eyebrow`, `title` (html), `lede`, `facts` array; `photo`/`tone`/`actions`/`visual`/`ticker`/`breadcrumbs` sidebar (re-render) | Ticker from `SERVICES`; post count live | — |
| Page-builder pages | `photo_band` block | text + select | `eyebrow`, `caption`; `photo` select (key into `photos.json`) re-render | — | Photo is a select, not an image field |
| Page-builder pages | Blocks `trust_strip`, `mode_selector`, `industries_band`, `coverage_map`, `how_it_works`, `quote_cta`, `comet_difference`, `origin_story`, `mission_vision`, `numbered_cards`, `checklist_panel`, `contact_details`, `quote_form`, `location_details`, `stat_band`, `testimonials`, `rich_text` | combined (text + array) | Every field in the chunk 1 contract; arrays (`clients`, `cards`, `stats`, `items`, `hours`, `bullets`, `specs`) with nested regions | Values from `site.json` shown in blocks: `@data[site]` or sidebar | — |
| Page-builder pages | Blocks `service_listing`, `industry_listing`, `post_list` | text + derived | headings/`emptyMessage`; listed items from collections (`@file` or edited at source) | Items derived | — |
| `/privacy`, `/terms`, editor-made text pages | Body + head | text | `@content` on the body wrapper; `eyebrow`, `notice`, `title`; `showContact` sidebar | Contact block from `site.json` | — |
| `/blog/*` (40) | Post header | text | `title`, `summary` (Caps `prop`), `author`; tags array | Date, read time computed | — |
| `/blog/*` | Body | text | `@content` around `<slot />` | — | — |
| `/blog/*` | Post CTA | data-file (needs a home) | Proposed `@data[layouts].post.*` | **Hardcoded in `BlogPostLayout`** | — |
| `/blog/*` | Related posts | derived | Other entries (`@file` or edit at source) | — | — |
| `/404` | System page | none | — | Hardcoded template (audit census) | Not an editor page (no collection entry) |

## Services + industries (chunk 8)

Scope: plan.md chunk 8 — editable regions on the 12 service pages (`ServicePillarLayout`,
`ServicePage` → `ServiceBlocks`, `src/components/service-blocks/*`) and the 4 industry pages
(`IndustryLayout`, `IndustryPage`). No page blocks, no blog layout (chunk 9). Follows the
§ Shared (chunk 7) contract; deviations are D8-3 and D8-4.

### Files

| File | Change |
| --- | --- |
| `src/components/service-blocks/ServiceBlocks.astro` | Editor build: `<div class="svc-blocks" data-editable="array" data-prop="content_blocks" data-component-key="_type">`, one `<div class="svc-blocks__item" data-editable="array-item" data-component={_type} data-literal-look={JSON look}>` per block. Production branch is the original map |
| `SectionHead.astro` | `eyebrow`, `heading`, `lede` text regions; new `ledeType` prop (`data-type`) |
| `ServiceText.astro`, `CargoGrid.astro`, `FeatureGrid.astro` | `bullets` / `items` arrays; primitive items via `<editable-text data-prop="">`; `feature_grid` items `title`, `body` |
| `CostCompare.astro` | `lede` (`data-type="text"`, inline Markdown), `illustrativeNote`, `footnote`; per table `standard.`/`ours.` `title`, `titleNote`, `rows` array (`label`, `value`), `totalLabel`, `totalValue`. Editor build splits the `<tbody>`: rows in one (the array), total row in a second |
| `ServiceRelated.astro` | **New**, registered `service_related`. The "Related services" section moved out of the layout; looks up `relatedSlugs` itself; cards' `title`/`blurb` are `@file` regions; eyebrow `@data[layouts].service.relatedEyebrow` |
| `src/components/industry/IndustryServices.astro` | **New**, registered `industry_services`. The services route card moved out of `IndustryLayout`; looks up `serviceSlugs`; `industry` name by `data-literal-industry` (eyebrow); count re-computed; `@file` titles/blurbs; heading `@data[layouts].industry.servicesHeading` |
| `src/layouts/ServicePillarLayout.astro` | Hero `title`/`equityLine`/`blurb` (Caps `prop`), phone `@data[site].phone`; facility spec strip array; How it works headings; FAQ array + editor-only inline script (D8-5) + blueprint; `<EditableComponent name="service_related" prop="relatedSlugs">`; industries-that-buy headings + `@file` chip titles; closer `@data[layouts].service.closers.<category>.title/.body`. Related-section CSS moved to `ServiceRelated.astro` |
| `src/layouts/IndustryLayout.astro` | Hero `title`/`equityLine`/`heroLede` (Caps `prop`), `buyer` (`<editable-text>` inside an editor-only `<span>`, D8-6), eyebrow `@data[layouts].industry.eyebrow`, phone; `<EditableComponent name="industry_services" prop="serviceSlugs" literals={{ industry }}>`; How it works headings; closer `@data[layouts].industry.closer.*`. Route-card CSS moved to `IndustryServices.astro` (its `.ind__h2` rules duplicated there) |
| `src/components/industry/IndustryPage.astro` | `challengesSection.*`, `cargoSection.*`, `whySection.*` text regions; `challenges` array (`challenge`, `answer`); `cargoExamples` primitive array; blueprints for both. Flag read inline (D8-3) |
| `src/components/animations/HowItWorksFlow.astro` | `@data[process].steps` array, `title`/`body` text regions (also on the home page's How it works block). Flag read inline (D8-3) |
| `src/cloudcannon/componentMap.ts` | `...serviceBlockComponents` (`service_text`, `cargo_grid`, `feature_grid`, `cost_compare`), `service_related`, `industry_services` |
| `src/cloudcannon/editor.css` | `.svc-blocks` grid (same `--s-20` gap as `.pillar__body`); empty array regions in `<main>` keep a 3rem target under `.cms-editor-active` |

### Census rows covered

| Page | Section | Implemented as |
| --- | --- | --- |
| `/services/*` | Hero (3 flavours) | text regions: `title`, `equityLine` (when set), `blurb` via Caps `prop`; phone `@data[site].phone` |
| `/services/*` | Facility spec strip | array `@data[layouts].service.facilityFacts`, items `value`, `label`; `<template>` blueprint |
| `/services/*` | Body blocks | page-builder array `content_blocks` (`data-component-key="_type"`), 4 registered blocks with nested text/array regions; `look` passed as `data-literal-look` |
| `/services/*` | How it works | `@data[layouts].service.howEyebrow/.howHeading`; array `@data[process].steps` (`title`, `body`) |
| `/services/*` | FAQ | array `faqs` (`q`, `a`); `@data[layouts].service.faqEyebrow/.faqHeading`; blueprint |
| `/services/*` | Related services | component `service_related` on `relatedSlugs`; nested `@file` and `@data` regions |
| `/services/*` | Industries that buy it | `@data[layouts].service.industriesEyebrow/.industriesHeading`; chip titles `@file[/src/content/industries/<slug>.md].title` |
| `/services/*` | Closer | `@data[layouts].service.closers.<category>.title/.body` |
| `/industries/*` | Hero | `title`, `equityLine`, `heroLede` (Caps `prop`), `buyer`; eyebrow `@data[layouts].industry.eyebrow`; phone |
| `/industries/*` | Services route card | component `industry_services` on `serviceSlugs` |
| `/industries/*` | Challenges / cargo / why | `challengesSection.*`, `cargoSection.*`, `whySection.*`; arrays `challenges`, `cargoExamples` |
| `/industries/*` | How it works, closer | `@data[layouts].industry.howEyebrow/.howHeading/.closer.title/.closer.body`; `@data[process].steps` |

Every bound key has an explicit input (services/industries `_inputs`, the four
`*.cloudcannon.structure-value.yml` blocks, `_structures.faqs/challenges/section_intro/price_tables/price_rows/title_body_items/facts/closer/service_closers`, `file_config` for `layouts`/`process`/`site`); text regions sit only on `text`/`textarea` fields, plus `cost_compare.lede` (`markdown`, `data-type="text"`).

**Not wired (visible, no region), and why:**

| Element | Why |
| --- | --- |
| Hero eyebrow `Service · {category}` | Category name from code (`SERVICE_CATEGORY_LABEL`, C2-9 / chunk 7 OQ2); `category` is a sidebar select |
| Breadcrumbs, watermark word, industry monogram | Derived from `title` (edited on the heading) or fixed labels |
| Managed-flavour mode ticker | Decorative, `aria-hidden`, every service's `title` (edited on that service) |
| Hero-art scenes | Presentational GSAP scenes (`animation` hidden) |
| "Get a Quote" buttons | Shared CTA label in code (C2-9, chunk 7 OQ1) |
| Industry card eyebrow "Services we recombine for {industry}", "NN modes" | Computed in `industry_services`; re-render on selection change |
| Which industries list a service ("Industries that buy it") | Derived from each industry's `serviceSlugs` — edited on the industry pages; shows on service pages after a build |
| How it works step numbers/icons | Index-derived |
| Empty optional fields (`equityLine` on pages without one, empty `bullets`, a null `lede`) | No element to host a region (conditional guards). Set in the sidebar: inside a block the block re-renders at once; in the layouts (`equityLine`) it shows after a build |

### Production output

`diff -r` of `.vercel/output/static` against the pre-chunk build (HEAD) — 22 entries, all from
moving two sections into registered components (D8-2):

- 16 HTML files (12 service, 4 industry pages): the moved sections' `data-astro-cid-*` values
  change (`aaw5fb3k` → `apxdov3e` on the related-services section, `hqjii6ef` → `bksuleeb` on the
  industry route card) and the one changed CSS filename in each page's `<link>`. With
  `data-astro-cid-*` and CSS hashes masked, every HTML file is byte-identical — same elements,
  attributes, text, whitespace and stylesheet order.
- 2 CSS files renamed (`cross-docking.*.css`, `building-materials.*.css`): the moved rules under
  the new scope id (and `.ind__h2` duplicated into `IndustryServices`, +157 B).
- 2 new 1-byte JS files (`cross-docking.149100a3.l0sNRNKZ.js`, `building-materials.af35ed60.l0sNRNKZ.js`):
  empty Rollup stubs from the editor-only registration graph (`componentMap.ts` now imports the
  two new components; the dead dynamic import is dropped but its modules are still loaded). No
  page references them (only the SSR function's static-asset list). Gating the import with an
  inline `import.meta.env` check did not remove them.
- Full-page screenshots (`reducedMotion: reduce`, after scrolling) of all 16 pages at 1280 and 390
  px: **PNG bytes identical** before/after (32 pairs).

### Verification

| Check | Result |
| --- | --- |
| `pnpm check` | 0 errors, 0 warnings, 4 hints (pre-existing) |
| `pnpm prerender:verify` / `pnpm build` / `pnpm sitemap:verify` | 30/30 · pass · 67/67 |
| `npx @cloudcannon/cli validate .` | pass |
| Editor build regions in `<main>` (`data-editable` + `<editable-text>` + `<editable-component>`) | services 58–112 (cross-docking 93, distressed-load-recovery 94, dry-van-ltl 86, flatbed-ltl 112, flatbed-open-deck 81, freight-brokerage 77, full-truckload 58, hotshot 87, refrigerated 77, transloading 85, volume-ltl 59, warehousing-fulfillment 95); industries 83 each. Plus 164 header/footer per page (chunk 7) |
| Path resolution (script: every region's `data-prop` walked from the page's entry file, `@data[…]` data file or `@file[…]`, array-items by index; `_type` = `data-component`; components registered; text values are strings) | 0 errors on all 16 pages |
| Playwright, editor build, `inEditorMode` + `cms-editor-active` injected — `/services/dry-van-ltl`, `/warehousing-fulfillment`, `/freight-brokerage`, `/flatbed-ltl`, `/industries/construction`, `/machinery-equipment` | 0 console errors/warnings; 0 regions hidden (`checkVisibility` with opacity/visibility, non-zero box); FAQ answers all open; registration chunk loaded, 6 components in `cc_components` |
| Re-render check (each `cc_components[_type]` called with the entry's block data + literal look; lookup components with the slugs, then with one slug) | Same text and same region count as the build output for every block and both lookups; `look` heading class preserved; one slug → one card |
| Click test | Click on an FAQ question region: accordion stays open; click on the +/− mark: closes (control). Click on a related-card title region inside its link: no navigation (stand-in for the runtime's link guard, as chunk 7) |
| Preview (editor build, no `inEditorMode`) | Animates as production, FAQ toggles normally, no registration chunk, 0 errors |
| Layout in the editor build vs production (page heights, 16 pages × 2 widths) | Identical (after D8-6) |
| Registration chunk | 207,553 B (50,446 B gzip), was 74 KB: the six components plus `services.ts`'s eager glob of the 16 entry files. Editor-only |

### Decisions and why

- **D8-1 — Service hero and industry sections stay primitive regions in their layouts, not registered components.** The layouts read `SITE`, photo registry and hero-art slots, and extracting them would move their styles (production diff). Every hero/section value is a direct field; the computed bits (watermark, crumbs, category eyebrow, small caps) are covered by the Caps decision (chunk 7) or listed above. Changing `category` (hero flavour) or an empty-to-set `equityLine` shows after a build.
- **D8-2 — Related services and the industry route card became registered lookup components** (`service_related`, `industry_services`), per the cross-collection select rule: the slug lookup must run inside a re-renderable component. The markup and CSS moved unchanged; the cost is the scope-id-only production diff above, accepted as justified (pixel-identical). Prop contract: the slugs array spread (numeric keys; `industry` via `data-literal-industry`); both filter out non-numeric keys, which also drops the `data-astro-cid-*` prop Astro passes from the layout.
- **D8-3 — `ServiceText`, `HowItWorksFlow` and `IndustryPage` read `import.meta.env.PUBLIC_EDITOR_BUILD` inline instead of importing `edit()`/`EditableText`.** Astro orders a page's stylesheets by import position (`getParentExtendedModuleInfos` sums import indices; ties go to the deeper module). One extra import in these styled components (each the lowest-order module of its CSS chunk) moved the global stylesheet ahead of the component CSS on all 12 service pages, or swapped the industry/scene CSS on the 4 industry pages — a cascade change on production. Inline flag = same semantics (`ed ? value : undefined`, `<editable-text>` only when `ed`), zero new imports. New imports elsewhere are placed **after** existing ones. Anyone adding an import to a styled service/industry component should re-check the `<link>` order.
- **D8-4 — Block array-item wrappers exist on the editor build only** (`.svc-blocks` / `.svc-blocks__item` divs). The runtime renders a component's output *into* its array-item element, so the block's own `<section>` can't be the item; production keeps the flat `.pillar__body` grid and `editor.css` gives the wrapper the same gap (page heights identical).
- **D8-5 — FAQ accordions in the Visual Editor:** an `is:inline` script rendered only on the editor build (`{editorBuild && <script is:inline>}`, no bundle, nothing on production) opens every `<details>` when `inEditorMode` and calls `preventDefault()` on clicks inside a text region in a `<summary>`. The mark still toggles. The FAQ blueprint is `open`.
- **D8-6 — `buyer` sits in an editor-only `<span>`** with "For:": `.ind__buyer` is `inline-flex`, so a bare `<editable-text>` became its own flex item and changed the wrap (+22 px at 390 px).
- **D8-7 — `cost_compare` rows:** editor build renders two `<tbody>`s so the rows array holds only rows (array purity); table styles target `th`/`td`, unaffected.
- **D8-8 — `HowItWorksFlow` steps are bound by index** (`@data[process].steps`, min/max 3 in config). Reordering moves text, not icons, until the next build.
- **D8-9 — No `<template>` blueprints inside registered blocks:** an emptied list re-renders away (its `length > 0` guard) and is refilled from the sidebar, where the block re-renders live. Layout-level arrays (facts, FAQs, challenges, cargo) have blueprints.

### Open questions (default taken)

1. **Category eyebrow and hero flavour** — `Service · By trailer` etc. stay code; a `category` change re-styles the hero only after a build. Alternative: register the hero (needs the hero CSS moved out of the layout — production diff).
2. **Industries that buy a service** are edited on the industry pages only. Alternative: none needed; noted for editors (input comment on `serviceSlugs`?).
3. **`componentMap` keys `service_text` … `cost_compare`** share the registration namespace with chunk 9's page blocks: chunk 9 must not reuse these `_type` names for different components.
4. **Empty stub JS files** (2 × 1 B) from the editor-only registration graph. Default: accept. Alternative: a Vite alias that resolves `registerComponents` to an empty module on production builds (astro.config change).
5. **`relatedSlugs` emptied in the editor** shows the eyebrow over an empty list until the next build removes the section. Default: accept.

## Pages + posts (chunk 9)

Scope: plan.md chunk 9 — the 23 page-builder blocks (`src/components/sections/`) and the
`PageBlocks` dispatcher on the 11 `pages` entries and the `[...slug].astro` catch-all (via
`PageView`), the default-schema text pages (`TextPage`), and the blog post layout
(`BlogPostLayout`, `/blog/[slug]`). Plus the cross-phase labels "or call", "Explore" and "For:".
Follows § Shared (chunk 7) and the chunk 8 rules: `edit()` or the inline flag, no attribute
spreads on scoped-style elements, D8-3 (styled components read
`import.meta.env.PUBLIC_EDITOR_BUILD` inline — no new component imports), `_type` names
distinct from `service_text`/`cargo_grid`/`feature_grid`/`cost_compare`.

### Files

| File | Change |
| --- | --- |
| `PageBlocks.astro` | Editor build: `.page-blocks` `array` region (`content_blocks`, `data-component-key="_type"`), one `.page-blocks__item` array-item per block with `data-component`, `data-literal-look`, `data-literal-pagetitle` (heroes), `data-literal-posts` (`post_list`), `data-literal-posttotal` (hero with `postCount`), `data-alt` (listing parity). Hero with insets: D9-1. Production branch unchanged |
| `PageHero.astro`, `Wrap.astro` | Regions: `eyebrow`, `title` (html, `data-type="text"`), `lede`, `facts` array (`value`, `label`), `callLabel`, `emailLead`, `@data[site].phone/.email`. `Wrap` takes an optional `item` (array-item attrs + literals) for the copy column (D9-1). New props `callLabel`, `emailLead`, `pagetitle`/`posttotal` (literal aliases), `editorItem` |
| 21 other block components | Text regions on every rendered field; arrays `specs`, `clients`, `cards`, `stats`, `items`, `hours`, `bullets` with nested regions; `@data[site]` for phone/email/address/trust line/legal name; `@file[...]` for service/industry/post titles, blurbs, equity lines, ledes, summaries; `@data[testimonials].<index>.*` |
| `StatCountUp.astro` (animations) | `stats` array on `.stat-band`; `label`, `suffix` regions (number = sidebar: `value`/`source`/`format`) |
| `TextPage.astro` | `eyebrow`, `title`, `notice`; `@content` (`data-type="block"`) on an editor-only `.legal__content` div around `<Content />`, so the contact block stays outside; contact lines `@data[site].*` |
| `BlogPostLayout.astro` | `title`, `summary` (Caps `prop`), `author`, `@content` on `.post-body`; CTA and "Keep reading" moved to `layouts.json → post` + `shared.callLead` and wired; related titles `@file[/src/content/posts/<id>.md].title` |
| `ServicePillarLayout.astro` (×3), `IndustryLayout.astro`, `IndustryServices.astro`, `QuoteCTA.astro` | "or call" → `@data[layouts].shared.callLead`; "For:" → `industry.buyerLabel`; "Explore" → `industry.servicesCta` |
| `src/data/layouts.json`, `cloudcannon.config.yml` | `shared.callLead`, `industry.buyerLabel`, `industry.servicesCta`, `post.{ctaEyebrow, ctaHeading, ctaBody, relatedEyebrow}`; `_structures.shared_page_text`, `_structures.post_page_text`; inputs for the new industry keys |
| `content.config.ts`, 8 `*.cloudcannon.structure-value.yml`, 9 `src/content/pages/*.md` | New block label fields (D9-2): `page_hero.callLabel/.emailLead`, `mode_selector.cardCta/.allLabel`, `industries_band.cardCta`, `service_listing.cardCta`, `industry_listing.linkLabel`, `post_list.leadLabel`, `contact_details.directionsLabel/.facilityLinkLabel`, `location_details.directionsLabel`; defaults in the structure values, backfilled in the entries with today's text |
| `componentMap.ts`, `registerComponents.ts` | `...pageBlockComponents` registered (23 keys; 29 in `cc_components` with chunk 8's 6). Wrappers: every renderer queues a static-scene repaint (D9-4); `page_hero` with `part: "copy"` returns only the copy column (D9-1) |
| `src/lib/posts.ts` | `PostCard`, `toPostCard`, `fromPostCard` (D9-3) |
| `src/lib/gsapMotion.ts`, `src/lib/networkCycle.ts` | `keepStatic()` registry + `window.__ccRepaintStatic` (D9-4); call sites behind `import.meta.env.PUBLIC_EDITOR_BUILD`, compiled out on production |
| `editor.css` | Listing parity (D9-5); spacing for the editor-only `hours` array wrappers |

### Census rows covered

Every row of § Section census → Pages, posts:

- **Block list** (all page-builder pages and editor-made pages through `[...slug]`): array region,
  23 blocks registered, add/remove/reorder; `_type` = `data-component` on every item (checked).
- **`home_hero`**: `eyebrow`, `title`/`lede` (html, `data-type="text"`), `specsLabel`, `specs`
  (primitive array, `data-prop=""`), phone `@data[site].phone`. `showPhone` sidebar.
- **`page_hero`**: as Files; `photo`/`tone`/`actions`/`visual`/`ticker`/`breadcrumbs`/`postCount`
  sidebar, re-rendered live.
- **`photo_band`**: `eyebrow`, `caption`; `photo` select (sidebar, re-render).
- **The 17 combined blocks**: every text field rendered has a region, every array is an array
  region with nested regions, site values `@data[site]`.
- **`service_listing`, `industry_listing`, `post_list`**: headings, labels, `emptyMessage`;
  listed items bound with `@file` to the source entries.
- **Text pages**: `@content`, `eyebrow`, `title`, `notice`; contact block `@data[site]`.
- **Posts**: header (`title`, `summary`, `author`), body (`@content`), CTA (`@data[layouts].post.*`
  — the hardcoded copy now has a home), related posts (`@file` titles).

Rows/strings **not wired** (justified):

| What | Why |
| --- | --- |
| Multi-line headings (`textarea`, line breaks kept via `lineBreaks`): `comet_difference.heading`, `origin_story.heading`, `mission_vision.heading`, `numbered_cards.heading` | A `span` text region can't be trusted to keep the newlines (Enter = line break is the field's contract); a lost newline silently changes the heading. Edited in the sidebar; the block re-renders at once (Open question 1) |
| Numbers (`01`…), the post-count dateline (C5-5), "N min read", dates, "Updated" | Index- or data-derived |
| `stat_band` numbers | `value`/`source`/`format` drive a computed number (years in business, service count); sidebar |
| `trust_strip` dot, mission quote marks, `·` separators, address commas | Punctuation in code |
| `page_hero.watermark` — the outlined background word/number ("1995" on `/why-comet`, "48" `/carriers`, "ATL" `/contact`, "01" `/get-a-quote`, "12" `/services`, "Buyers" `/industries`) | Decorative and `aria-hidden`; it sits behind the copy column, so there is nothing to click on in the preview. Edited in the sidebar (`watermark` input); the hero re-renders at once, except on the inset pages (`/contact`, `/get-a-quote`, `/carriers`), where it shows after a build (D9-1) |
| "Get a Quote" buttons (C2-9), crumbs "Home"/"Blog"/derived crumb, "Industry · {name}" prefix, `SERVICE_CATEGORY_LABEL` ("By trailer"/"By facility"/"Managed" — shared with the mega-menu and OG cards) | Kept as code (chunk 7/8 decisions) |
| Post `category` eyebrow, `tags` (header and cards) | `select`/`multiselect` of `post_categories`/`post_tags` keys; edited in the sidebar |
| Quote form labels/options/button (`QuoteForm.astro`) | Developer-owned fields (block doc); options from `SERVICES` |
| Hero-art SVG text (scenes, out of scope) | Listed below |

Hero-art / scene strings (GSAP scene components, `aria-hidden`, not editable):
`HeroNetwork` — hub label (`ATLANTA` server-side; city labels Atlanta, Chicago, … from
`src/lib/usmap.ts` `CITIES`/`TOUR`); `TrailerMorph` — chips "Flatbed", "Dry Van",
"Refrigerated", "Hotshot"; `CoverageReveal` — "ATLANTA", "LILBURN · I-85 · HUB",
"CANADIAN BORDER", compass "N", "E", "S", "W"; `AnswerRelay` — "ONE CALL", "COMET NATIONAL",
"ATLANTA · ONE TEAM", lane labels "FLATBED", "DRY VAN", "REEFER", "TRANSLOAD", "TRUCKLOAD",
"WAREHOUSE"; `HowItWorksFlow` — no literal strings (steps from `process.json`, chunk 8).

### Production output

`diff -r` of `.vercel/output/static` against the pre-chunk build: **every HTML, CSS and JS file
byte-identical**. Only difference: 3 new 1-byte JS files (`_slug_.127b0e2d/.377e065d/.53fafda2.l0sNRNKZ.js`),
the same empty Rollup stubs as chunk 8 (§ chunk 8 Open question 4), from the 23 block components
now in the editor-only registration graph; no page references them. Since no HTML page changed,
the 1280/390 screenshot comparison is trivially 0.000 %. Production contains no `data-editable`,
`editable-text`, `data-literal`, `registerAstroComponent`, `cc_components`,
`__ccRepaintStatic`/`keepStatic` or `cms-editor-active` (grep, 0 hits).

Getting there needed whitespace-exact templates: replacing literal text with an expression
inside a nested expression drops adjacent spaces, so production branches write the whole run
as a template literal (`` `\n${label} ` ``, `` `${callLead} ${SITE.phone}` ``) and editor
branches add `{" "}`. Checked after every block.

### Verification

| Check | Result |
| --- | --- |
| `pnpm check` | 0 errors, 0 warnings (4 pre-existing hints) |
| `pnpm prerender:verify` / `pnpm build` / `pnpm sitemap:verify` | 30/30 · pass · 67/67 |
| `npx @cloudcannon/cli validate .` | pass |
| Editor build regions in `<main>` (`data-editable` + `<editable-text>`) | `/` 161, `/why-comet` 72, `/carriers` 35, `/contact` 22, `/get-a-quote` 23, `/locations/atlanta` 29, `/services` 53, `/industries` 68, `/blog` 87, `/privacy` 11, `/terms` 4, each post 13. Plus header/footer (chunk 7) |
| Path resolution (every region's `data-prop` walked from the entry file, `@data[…]`, `@file[…]`, `@content` against the Markdown body; array-items by index; `_type` = `data-component`) — 11 pages + 3 posts (oldest, middle, newest) | 0 missing paths, 0 `_type` mismatches, all values strings. 13 text-compare notes, all expected: html fields (`title`/`lede`/`heading` with accent spans/`<br>`) and the token labels `allLabel` (`{count}`) and `linkLabel` (`{industry}`) |
| Playwright, editor build, `inEditorMode` + `cms-editor-active`, all 14 pages × 1280/390 | 0 console errors/warnings; 0 hidden regions; 29 keys in `cc_components` (23 blocks + 6 chunk 8) |
| Re-render (each item's `cc_components[_type]` with the entry's block + its literals) | Same text and region count as the build for every block on the 9 page-builder pages, except: `home_hero` (scene label case, D9-4), `trust_strip`/`quote_form` (the built item also holds its inline `<script>`) |
| Mount re-render simulation (the runtime's `updateTree`/`updateNode` applied to each item, screenshot before/after) | 0.000 % on every block except: `how_it_works` 0.128 % (anti-aliasing on the drawn line), and photo heroes/`photo_band` (28–89 %: same photo, D9-6). Before D9-4 the scenes lost their end state (e.g. How it works: unfilled nodes, no line) |
| Hit test (centre of every text region is on top) and click test (6 regions inside links per page, runtime link guard stood in) | 0 covered regions on 12 pages × 2 widths; no navigation |
| Visible text in `<main>` not in a text region | Only the "not wired" rows above, numbers, dates and scene text |
| Editor vs production page heights (14 pages × 2 widths) | Identical except where the editor shows tickers as a static wrapped row (chunk 7 `editor.css`): `/services` hero ticker (+54 px at 1280, +381 at 390), home trust strip at 390 (+165) |
| Listing shading (`/services`, `/industries`): computed group backgrounds | Same as production |
| Preview (editor build, no `inEditorMode`) | 0 errors, no registration chunk |

### Decisions and why

- **D9-1 — A hero followed by insets is two kinds of array item.** The hero's copy column is the
  hero's item (via `Wrap`'s `item`, `data-literal-part="copy"`); each inset is its own item
  inside the hero's container. `registerComponents.ts` renders the whole hero for a `copy`
  item and returns only the copy column. Restructuring the template instead (shell inside an
  expression, `Fragment` vs `section` tags) changed production whitespace and attributes.
  Costs: hero shell options (photo, tone, watermark, ticker, visual) on `/contact`,
  `/get-a-quote`, `/locations/atlanta`, `/carriers` show after a build, and a block added
  between a hero and its insets appears inside the hero until the build regroups it.
- **D9-2 — Labels.** Labels shared by layouts live in `layouts.json` (`shared.callLead`,
  `industry.buyerLabel`, `industry.servicesCta`, `post.*`); labels belonging to one block are
  block fields with structure-value defaults, backfilled with today's text. Token labels
  (`allLabel` `{count}`, `linkLabel` `{industry}`) show the token while their region is
  being edited, the filled text after re-render.
- **D9-3 — Collections in a browser re-render.** `post_list` and a `postCount` hero read the
  posts collection, which `getCollection` can't do in the browser (the render threw, which the
  runtime would show as an error card). `PageBlocks` passes the post cards (`PostCard`:
  id, title, summary, category, heroAlt, date, minutes) as `data-literal-posts` and the total
  as `data-literal-posttotal`; the blocks use them when given. Editor build only (~12 KB
  attribute on `/blog`).
- **D9-4 — GSAP scenes repaint after a re-render.** The runtime's `updateNode` resets every
  non-editable element's attributes to the server render, which strips the inline styles the
  scenes' static (editor) end state set. `scene()` and `runNetworkCycle` register their static
  painters (`keepStatic`); every registered renderer queues `window.__ccRepaintStatic()`
  just after the runtime applies the render. Call sites sit behind
  `import.meta.env.PUBLIC_EDITOR_BUILD`, so production JS is byte-identical.
- **D9-5 — Listing parity.** `.services-group`/`.industries-group` shade `:nth-child(even)` of
  `<main>`; inside an item the count restarts, so `PageBlocks` computes each listing's
  production parity (`data-alt`) and `editor.css` shades by it.
- **D9-6 — Photos in a re-render** use the source image (`astro:assets` can't run the image
  service in the browser): same picture, no `srcset`, until the next build.
- **D9-7 — Editor-only wrappers** where an array would otherwise share a parent with other
  regions: `hours` (`location_details`, `quote_form`, with `editor.css` gaps), the text-page
  body (`@content`), `origin_story.body` (`data-type="block"` host). Editor build renders all
  array entries (no null filtering) so index pairing holds; regions only on non-null values.

### Open questions (default taken)

1. **Multi-line headings** (4 blocks) are sidebar-only. Alternative: confirm in the Visual
   Editor whether a `span` region keeps `\n`, and wire them if it does.
2. **Hero shell options on pages with insets** show after a build (D9-1). Alternative:
   render the inset blocks inside the hero's own item (one item, insets as a nested array) —
   needs a content-model change.
3. **Tickers** show as a wrapped static row in the editor (page taller). Default: accept (chunk 7).
4. **Empty stub JS files** — now 5 in total (2 chunk 8 + 3 here). Same alternative as chunk 8.
5. **`testimonials` block** is wired (`@data[testimonials].<index>`) but on no page, so only
   re-render-tested indirectly (registered; paths not resolved against a page).
6. **Scene label case** — the hero network's hub label flashes `ATLANTA` (server text) before
   the repaint writes "Atlanta". Default: accept.

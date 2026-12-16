# Phase 1 — Audit

Site: Comet National marketing site (`/home/user/comet-national-website`, repo root).
SSG: **Astro 5** (`astro ^5.5.0`), `src/content.config.ts` with `glob()` loader. Detected by
`npx @cloudcannon/cli configure detect-ssg` → `astro`. Audit script:
`.claude/skills/migrate-to-cloudcannon/scripts/audit-astro.sh` (output used below).
Project rules in `CLAUDE.md` (the operating manual) hold for every later phase.

## Checklist

- [x] Astro version and dependencies
- [x] Content collections
- [x] Pages and routing (every route listed)
- [x] Layouts and components
- [x] Classifying static pages — census table
- [x] Primitive-vs-computed census
- [x] Frontmatter co-location census (no `componentMap.ts` yet — recorded as N/A, re-run in Phase 4)
- [x] Build pipeline
- [x] Flags and special patterns
- [x] Site-wide facts (hosting, headers, redirects, forms)
- [x] Load-time behaviour
- [x] Existing hydration errors (N/A — no framework islands)
- [x] Markdown-extension syntax
- [x] Sizing → `plan.md` written (2/3 tripped)

## 1. Versions and dependencies

| Item | Finding |
| --- | --- |
| Astro | `^5.5.0` (Astro 5 — no upgrade question) |
| Bookshop | None (script: "No Bookshop markers") |
| Framework integrations | **None.** No React/Vue/Svelte/Solid. All components are `.astro` with inline `<script>`s; no `client:*` directives anywhere. |
| Integrations | `@astrojs/mdx`, `@astrojs/sitemap` (+ local `sitemapAlias()` — must stay after `sitemap()`), `@astrojs/vercel` adapter |
| CSS | Tailwind 4 via `@tailwindcss/vite`, plus hand-written tokens in `src/styles/*.css` and scoped `<style>` blocks per page |
| Markdown | `remark-smartypants` (`dashes: "oldschool"`), local `rehypeSmallCaps` (`src/lib/rehype-smallcaps.ts`) — wraps acronyms in small caps at build. MDX enabled but **no `.mdx` files exist**. |
| Other build deps | `satori` + `sharp` (OG PNG generation at build), `gsap` (scene animations), `@aws-sdk/client-sesv2` (quote API only), `zod` |
| Package manager | **pnpm 11.0.8** (`packageManager` field, `pnpm-lock.yaml`, `pnpm-workspace.yaml` with `allowBuilds: esbuild, sharp`). **A tracked `package-lock.json` also exists** — CloudCannon's build suggestions offered both `npm i` and `pnpm i`; Phase 2 must pin pnpm. |
| Node | No `.nvmrc` / `.node-version` / `engines`. `@types/node ^22`. Orchestrator brief: Node 22. |

## 2. Content collections

### `posts` (existing)

| Field | Value |
| --- | --- |
| Loader | `glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" })` |
| Structure | Flat files, `src/content/posts/<YYYY-MM-DD>-<slug>.md`. 40 files, 0 drafts, 0 `.mdx`. No co-located folders. |
| Schema | `title` string 3–120 (req) · `summary` string 10–320 (req) · `publishedDate` coerce.date (req) · `updatedDate` date? · `draft` bool default false · `author` string default "Comet National" · `tags` string[] default [] · `category` string? · `heroImage` `image()`? (co-located, relative path) · `heroAlt` string? · `ogImage` string? |
| Frontmatter in use | All 40 files use exactly: `title, summary, publishedDate, draft, author, category, tags`. None use `heroImage`/`heroAlt`/`ogImage`/`updatedDate`/`slug`. |
| Route | `src/pages/blog/[slug].astro`, `params.slug = post.id` = filename (no frontmatter `slug` anywhere). CC URL → `/blog/[slug]` (filename-based, **no trailing slash** — `trailingSlash: "never"`). |
| Consumed by | `src/lib/posts.ts` (`getPublishedPosts`, `postPath`, `postOgImage`, reading time), `blog/index.astro`, `blog/rss.xml.ts`, `blog/[slug]/og.png.ts`, `src/lib/sitemap-lastmod.ts` (lastmod from `publishedDate`/`updatedDate`). |
| Body | Rendered as the page (`render(post)` → `<Content />` inside `BlogPostLayout`) — candidate for `@content` editable in Phase 4. |
| Author | Free string, not a reference. All posts use "Comet National". |
| Notes | Files are also produced by an external "blog-autogen pipeline" (comment in `content.config.ts`) — schema is its contract; Phase 2/3 must not rename fields. Filename date prefix is part of the public URL — renaming needs a redirect (CLAUDE.md). `heroImage` is `image()` → uploads must be co-located/relative (`src/assets` style), not `public/`. |

### Data that is not in a collection (TS singletons in `src/lib`)

| File | Holds | Editor-visible? | Consumers |
| --- | --- | --- | --- |
| `site.ts` | `SITE`: url, name, legalName, tagline, subline, trustLine, foundingYear, phone, phoneE164, email, address, areaServed, hours, socials, defaultOgImage | Yes (header, footer, heroes, CTAs, JSON-LD) | Almost every page/layout, `nav.ts`, `schema.ts`, `seo.ts`, `posts.ts`, rss, scripts (`SITE.url`); `astro.config.mjs` mirrors `url` |
| `services.ts` | `SERVICES` (12: slug, title, category, blurb, equityLine, animation, schemaServiceType, faqs[]), `SERVICE_CATEGORY_LABEL`, `SERVICES_BY_CATEGORY`, `INDUSTRIES` (4: slug, title, blurb, serviceSlugs, equityLine, heroLede, buyer, cargoExamples[], challenges[], animation, whyComet), helpers `getService`, `getIndustriesForService` | Yes (service/industry heroes, FAQs, hubs, ModeSelector, IndustriesBand, footer, mega-menu) | Service + industry pages/layouts, hubs, `nav.ts`, `og/pages.ts`, Footer, ModeSelector, IndustriesBand, 404, atlanta |
| `nav.ts` | Mega-menu taxonomy — derived from `services.ts` + a few literal labels/CTA lines ("Need a partner?", "Talk to a person", …) | Yes | Header, MegaMenu |
| `photos.ts` | Photo registry: key → imported `src/assets/photos/*.jpg`, alt, credit, focus; `photoForService`, `photoForIndustry` | Alt text + image swaps | HeroPhoto, PhotoBand, all heroes |
| `og/pages.ts` | OG card registry (static + derived from SERVICES/INDUSTRIES) rendered at `/og/<key>.png` | Card titles (indirectly) | `og/[key].png.ts`, BaseHead |
| `schema.ts`, `seo.ts` | JSON-LD + canonical logic | No (developer) | — |
| `emailTemplates.ts` | Quote email bodies (server-side, Vercel only) | No | `api/quote.ts` |
| `typography.ts`, `rehype-smallcaps.ts`, `motion.ts`, `gsapMotion.ts`, `networkCycle.ts`, `usmap.ts`, `sitemap-*.ts`, `sanity.ts` | Logic | No | — |

All are **synchronous module imports**; many consumers (nav, footer, OG registry, components) call them at module scope. Any move to `getCollection()` makes those call sites async — see Decisions D3.

Hardcoded arrays inside components/pages (editor-visible copy, not in any singleton):
`CometDifference.astro` (3 cards), `Testimonials.astro` (3 quotes — **component is not used by any page**), `TrustStrip.astro` (client list), `carriers.astro` (`reasons`, `requirements`), `why-comet.astro` (`values`, `differentiators`), `ServicePillarLayout.astro` (`CLOSERS` per category + spec-strip facts), per-service `relatedSlugs`, plus literal copy in `Hero`, `HowItWorks`, `CoverageMap`, `StatBand`, `QuoteCTA`, `IndustriesBand`, `ModeSelector` headings.

No JSON/YAML data files exist (script: "Data Files" empty).

### `sanity/` (record only)

Unused Phase-2 Sanity Studio scaffold (`sanity/schemas/`: service, industry, settings, testimonial, person, insight, faqItem, seo). `src/lib/sanity.ts` exists and `BaseHead.astro` references it; `image.domains: ["cdn.sanity.io"]` in config; `SANITY_*` env names in `.env.example`. **Not driving the site. No action** — but it signals the owner once planned a different CMS for the same data; see Open question Q1.

## 3. Pages and routing

`output: "server"` + `@astrojs/vercel`; every `.astro` route has `export const prerender = true`
(enforced by `pnpm prerender:verify`). `trailingSlash: "never"`, `build.format: "directory"`, `site: https://www.cometnational.com`, no `base`.

| Route file | URL | Data source | Kind |
| --- | --- | --- | --- |
| `src/pages/index.astro` | `/` | `SITE`; 10 section components (Hero, PhotoBand, TrustStrip, ModeSelector, CometDifference, IndustriesBand, HowItWorks, CoverageMap, StatBand, QuoteCTA) | static |
| `src/pages/why-comet.astro` | `/why-comet` | hardcoded + local arrays, `SITE` | static |
| `src/pages/carriers.astro` | `/carriers` | hardcoded + local arrays, `SITE` | static |
| `src/pages/contact.astro` | `/contact` | hardcoded, `SITE` | static |
| `src/pages/get-a-quote.astro` | `/get-a-quote` | hardcoded, `SITE`, `QuoteForm` | static (form) |
| `src/pages/locations/atlanta.astro` | `/locations/atlanta` | hardcoded, `SITE`, `SERVICES_BY_CATEGORY`, LocalBusiness schema | static |
| `src/pages/privacy.astro` | `/privacy` | hardcoded long prose | static |
| `src/pages/terms.astro` | `/terms` | hardcoded long prose | static |
| `src/pages/404.astro` | `/404` | hardcoded, `SERVICES` | static (system) |
| `src/pages/services/index.astro` | `/services` | hero copy + `SERVICES_BY_CATEGORY` listing | static hub |
| `src/pages/services/{12}.astro` — flatbed-ltl, dry-van-ltl, volume-ltl, full-truckload, flatbed-open-deck, refrigerated, hotshot, transloading, cross-docking, distressed-load-recovery, warehousing-fulfillment, freight-brokerage | `/services/<slug>` | `getService(slug)` + `ServicePillarLayout` (hero, FAQs, related, industries, closer) + 2–3 hardcoded body `<section>`s + `pageTitle`/`description`/`relatedSlugs` + hero-art animation slot | static, sibling pages |
| `src/pages/industries/index.astro` | `/industries` | hero copy + `INDUSTRIES` listing | static hub |
| `src/pages/industries/{4}.astro` — construction, manufacturing-industrial, building-materials, machinery-equipment | `/industries/<slug>` | `INDUSTRIES` entry + `IndustryLayout` + 3 sections (headings hardcoded, lists from data) + hero-art slot | static, sibling pages |
| `src/pages/blog/index.astro` | `/blog` | hero copy + `getPublishedPosts()` (lead + cards) | listing |
| `src/pages/blog/[slug].astro` | `/blog/<post.id>` | `posts` collection | dynamic (40) |
| `src/pages/blog/[slug]/og.png.ts` | `/blog/<slug>/og.png` | satori | endpoint, prerendered |
| `src/pages/blog/rss.xml.ts` | `/blog/rss.xml` | posts | endpoint, prerendered |
| `src/pages/og/[key].png.ts` | `/og/<key>.png` | `og/pages.ts` | endpoint, prerendered |
| `src/pages/api/quote.ts` | `POST /api/quote` | SES + Turnstile | **SSR (`prerender = false`)** — absent from static output; CloudCannon cannot serve it |

No pagination, no taxonomy routes (tags exist in frontmatter but have no pages). No redirects in `astro.config.mjs`.

Service pages are not uniform in body markup: 8 share `svc-h2/svc-lede/svc-bullets/svc-grid`; `flatbed-ltl` (cost-trap comparison, cargo grid), `full-truckload`, `transloading` (modes grid), `volume-ltl` have bespoke sections and scoped CSS. Each page also slots a unique GSAP animation component as hero art (mapped 1:1 to `ServiceItem.animation`). Industry pages are uniform (same 3-section shape; only headings differ).

## 4. Layouts and components

- `BaseLayout.astro` — BaseHead (meta, OG via registry, JSON-LD, GoogleTag), Header (+MegaMenu from `nav.ts`), default slot, Footer (from `SITE` + `SERVICES_BY_CATEGORY`), StickyMobileCallBar.
- `ServicePillarLayout.astro` (635 lines) — three hero "flavors" by `service.category` (trailer/facility/managed), breadcrumbs, `ServiceSchema` (Service + FAQPage JSON-LD), body slot, FAQ list, related services, industries that buy it, category closer CTA (`CLOSERS`). Hero copy all from `ServiceItem`.
- `IndustryLayout.astro` (308 lines) — hero from `IndustryItem`, ItemList schema, body slot, services route card, CTA.
- `BlogPostLayout.astro` — Article JSON-LD, title/summary/meta, `<slot />` body.
- Sections (`src/components/sections/`): Hero, PhotoBand (props), TrustStrip, ModeSelector, CometDifference, IndustriesBand, HowItWorks, CoverageMap, StatBand, QuoteCTA, Testimonials (unused). Good page-builder block candidates — but most take **no props**; copy is literal inside the component.
- UI: `Button` (styled `<a>`), `Caps` (renders text via `set:html` after acronym wrapping), `HeroPhoto` (astro:assets `<Image>`), `QuoteForm`.
- Animations (`src/components/animations/`, 22 files): GSAP/SVG scene components, presentational, no editable copy (StatCountUp holds the stat numbers/labels).
- No `astro-icon`.
- Images: all photos via `astro:assets` from `src/assets/photos/` through the `photos.ts` registry (must stay in `src/assets`). Logos/icons/fonts/`og-default.jpg` in `public/`. Blog `heroImage` is `image()` (co-located). Adapter `imageService` is off on the editor build (`PUBLIC_EDITOR_BUILD=true`) so sharp optimizes at build time.
- Presentational wrappers inside copy: `<Button>`, `<Caps>`, and inline `<span class="sc">LTL</span>` / `&nbsp;` / `<br/>` in hardcoded headings (e.g. why-comet "Six words.<br/>Everything we do.") — styled HTML that must be normalized when copy moves to fields (see §6).

## 5. Static-page classification — census table

Applied per `../audit.md § Classifying static pages` and `page-building.md § When to reach for a page builder` (any of: 2+ distinct sections, 5+ strings, sections reusable elsewhere ⇒ page builder).

| Page file | Distinct content sections | Layout repeated on other pages? | Editor will add similar pages? | Recommended pattern | Needs editable region? |
| --- | --- | --- | --- | --- | --- |
| `src/pages/index.astro` | hero, photo band, trust strip, mode selector, difference cards, industries band, how-it-works, coverage map, stat band, quote CTA | No (sections reusable) | Maybe (landing pages) | Page builder (`pages/index.md`, `content_blocks`) | Yes |
| `src/pages/why-comet.astro` | hero, origin story, mission/vision, values (6), differentiators, CTA | No | Maybe | Page builder | Yes |
| `src/pages/carriers.astro` | hero, reasons list, onboarding requirements, CTA | No | Maybe | Page builder | Yes |
| `src/pages/contact.astro` | hero, contact details (from SITE), quote CTA | No | No | Page builder (one-off route, not on Add button) | Yes |
| `src/pages/get-a-quote.astro` | hero/intro, QuoteForm, side copy | No | No | Page builder (one-off; form stays a fixed component/block) | Yes (copy only; form fields stay developer-owned) |
| `src/pages/locations/atlanta.astro` | hero, dock/services list, location details, CTA | Would be, if more locations | Yes (future locations) | Page builder now (only 1 location); revisit as `locations` collection if a 2nd location appears | Yes |
| `src/pages/services/index.astro` | hero, grouped service listing (derived), CTA | Like industries hub | No | Page builder (hero + CTA blocks; listing is a reference block reading `services`) | Yes |
| `src/pages/industries/index.astro` | hero, grouped industry listing (derived), CTA | Like services hub | No | Page builder (same as services hub) | Yes |
| `src/pages/blog/index.astro` | hero, lead post, post grid (derived) | No | No | Page builder entry for hero copy (`pages/blog.md`); post list stays derived | Yes (hero) |
| `src/pages/services/*.astro` (12) | hero (from data), 2–3 body sections, FAQs, related, industries, closer | **Yes — 12 siblings on `ServicePillarLayout`** | Yes (new service modes) | **Fixed-schema `services` collection** (hero fields + FAQs + `content_blocks` for the varying body sections) | Yes |
| `src/pages/industries/*.astro` (4) | hero, challenges grid, cargo list, why-Comet | **Yes — 4 siblings on `IndustryLayout`** | Yes | **Fixed-schema `industries` collection** | Yes |
| `src/pages/privacy.astro` | title, long prose | Yes (terms) | No | `default` schema in `pages` (markdown body) | Body only |
| `src/pages/terms.astro` | title, long prose | Yes (privacy) | No | `default` schema in `pages` (markdown body) | Body only |
| `src/pages/404.astro` | system page | No | No | Hardcoded template | No |

Shared UI (per `cc-friendly-conventions.md § Shared-UI treatment table`):

| Section | Treatment |
| --- | --- |
| Header / mega-menu (`nav.ts`) | `navigation` data file for the literal labels + CTA lines; service/industry groups stay derived from the collections |
| Footer (`Footer.astro`) | `footer` data file for any literal copy; service columns stay derived; NAP from `site` data file |
| Site settings (`SITE`) | `site` data file (editor fields: phone, email, address, hours, tagline, subline, trustLine, socials) |
| Category closers (`ServicePillarLayout` `CLOSERS`) + `QuoteCTA` | `cta` data file (shared, rendered by layouts) |
| Photo registry (`photos.ts`) | Stays code-owned for imports; alt/credit/focus may move to a data file (Phase 2 decides) — images stay in `src/assets/photos/` |
| Testimonials | Component unused; if revived, `testimonials` data file |

### Primitive-vs-computed census (route files and layouts with ≥3 interpolations)

| File | Interpolation | Kind | Action |
| --- | --- | --- | --- |
| `index.astro` | `` `${SITE.name} — ${SITE.tagline}` `` | computed (shared-data) | page `title` field |
| `why-comet.astro`, `carriers.astro`, `contact.astro`, `get-a-quote.astro`, `atlanta.astro`, hubs, 404 | `{SITE.phone}`, `tel:${SITE.phoneE164}`, `{SITE.email}`, address | computed (shared-data) | `@data[site]` binding or registered component |
| `atlanta.astro` | `{SITE.areaServed.length > 1 ? "the US + Canada" : "the US"}` | computed (ternary) | replace with a field |
| `carriers.astro`, `why-comet.astro` | `{r.title}` etc. over local arrays | primitive in a local array | move array to page front matter blocks |
| `ServicePillarLayout` | `<Caps text={service.title}/>`, `equityLine`, `blurb`; `watermarkWord = title.split(" ")[0]`; `categoryLabel` ternary; `CLOSERS[flavor]`; `SITE.phone` | `Caps` = computed (set:html); others computed | registered component / `@data` |
| `IndustryLayout` | `industry.title.charAt(0)`, `{industry.buyer}`, `getService` lookups | computed (lookup) | extract to registered component |
| industry pages | `{industry.challenges.map(...)}`, `{industry.cargoExamples.map(...)}`, `{industry.whyComet}` | primitive arrays/text (from TS) | primitive editables once data is in the collection |
| service pages | `getService("…")!`, `relatedSlugs` | computed (lookup) | `related` as a select of service slugs |
| `blog/index.astro` | `<Caps text={lead.data.title}/>`, summary | computed (`Caps`) + other-collection | not editable here (edit on post) |
| `BlogPostLayout` | `post.data.title/summary/author/date` | primitive / formatted date | primitive editables; date stays computed |

`Caps` is the main cross-cutting computed pattern: it renders via `set:html`, so a plain `data-editable="text"` on its output would save the wrapping spans. Phase 4 must either register `Caps`-using components or edit the raw text. Target: zero computed interpolations in route files.

### Frontmatter co-location census

N/A in Phase 1 — no `src/cloudcannon/componentMap.ts` exists yet. Re-run in Phase 4 once components are registered. Pre-flag: every section component currently takes no props; Phase 3 must give each block component props nested under its block object (not scattered top-level keys).

## 6. Flags and special patterns

- **Adapter build.** CloudCannon output path `.vercel/output/static`. `PUBLIC_EDITOR_BUILD=true` already disables Vercel image service + analytics in `astro.config.mjs`; nothing in `src/` reads it yet (needed for the form — see Forms).
- **Prerender invariant.** Any new route (e.g. a page-builder catch-all `src/pages/[...slug].astro`) must carry `export const prerender = true` on line 1, pass `pnpm prerender:verify`, and pass `pnpm sitemap:verify` after build (CLAUDE.md). New editor-created pages would publish to **production** (Vercel builds the same repo) and land in the sitemap + need OG cards.
- **Sitemap alias** (`sitemapAlias()` after `sitemap()`) and blog `lastmod` serializer must be untouched.
- **Styled HTML in copy** that will move to fields: `<span class="sc">…</span>` acronym markup, `&nbsp;`, `<br/>` in display headings, em dashes. Default: store plain text and let `Caps`/`rehypeSmallCaps` style acronyms (CLAUDE.md: "write plain `LTL` and let the build style it").
- **`set:html`**: `Caps.astro` (typography wrapping), `JsonLd.astro` (schema). Neither is content HTML.
- **JSON-LD derived from content**: `ServiceSchema` emits FAQPage from `service.faqs`; Article schema from posts; LocalBusiness from `SITE`. Moving data must keep these shapes.
- **OG cards** derived from SERVICES/INDUSTRIES + static registry; a new editor-created page has no card unless the registry reads the pages collection.
- **Sanity scaffold** — recorded, untouched.
- **Blog autogen pipeline** writes posts to the same folder; schema field names are a contract.
- **Uniqueness of service pages**: each has a bespoke GSAP hero animation (`animation` field already names it) and 4 have bespoke section markup + scoped CSS → these become distinct block types, not one generic section.
- No MDX components, no shortcodes, no inline HTML in posts.

## 7. Build pipeline

- `build` = `astro build` (no pre-build steps; OG PNGs, sitemap, alias generated inside the build). Verification scripts (`prerender:verify`, `sitemap:verify`, `redirects:*`) are separate and are not part of `build`.
- Install: `pnpm i` (pnpm 11.0.8 via `packageManager`; must not fall back to npm despite `package-lock.json`).
- Output: `.vercel/output/static` (not `dist`, which CC suggested).
- Env on CloudCannon: `PUBLIC_EDITOR_BUILD=true`. No server secrets needed (SES/Turnstile/Ads are optional or server-only; Turnstile widget and Google tag render only when their `PUBLIC_*` keys are set).
- `experimental.contentIntellisense: true`.

## Site-wide facts

| Fact | Value |
| --- | --- |
| Repo position | Site at the repository root; one CloudCannon site. `sanity/` is a sibling package (not a site). |
| Production host | **Vercel** (`@astrojs/vercel`, `vercel.json`). CloudCannon is **editing only**. |
| Headers | `vercel.json`: immutable cache for static assets; nosniff, Referrer-Policy, HSTS preload, Permissions-Policy, X-Frame-Options SAMEORIGIN on all; `X-Robots-Tag: noindex, nofollow` for `comet.delcoe.com` and `*.vercel.app`. **Stay on Vercel — no `.cloudcannon/routing.json`.** The CloudCannon preview domain has no noindex header — see Q6. |
| Redirects | `vercel.json` — 107 generated entries (legacy hosts flatbedltl.com, transload911.com, apex → www; slash/no-slash twins) from `migration/redirects.csv` via `pnpm redirects:build`. `trailingSlash: false`. Stay on Vercel. |
| Forms | `QuoteForm` on `/get-a-quote` → `POST /api/quote` (SSR, SES email, optional Turnstile, Google Ads conversion on success). Production elsewhere ⇒ **keeps its backend**. On the editor build the endpoint does not exist: Phase 4 must skip submission under `window.inEditorMode`. No sign-in/account forms. |
| Package manager | pnpm 11.0.8 |

## Load-time behaviour

| Mechanism | Files |
| --- | --- |
| `[data-reveal]` fade/rise, hidden until IntersectionObserver adds `.is-visible` (gated on `html.js`) | `src/lib/motion.ts`, `src/styles/motion.css` (`.reveal`, `.reveal-stagger`), `src/styles/flourish.css` (`.reveal-left/right/scale`, `.section-bar`), used on nearly every section in every page/layout |
| GSAP scene animations (timelines, scroll triggers) | `src/lib/gsapMotion.ts`, all 22 `src/components/animations/*.astro` (HeroNetwork, TrailerMorph, CoverageReveal, AnswerRelay, …) |
| Count-up numbers | `src/components/animations/StatCountUp.astro` (StatBand) |
| Ticker / cycling | `src/components/sections/TrustStrip.astro` (rAF/interval), `src/lib/networkCycle.ts`, managed-service "mode ticker" hero in `ServicePillarLayout` |
| Tilt / parallax | `data-tilt`, `data-parallax` attributes (motion.ts) |

Phase 4 must patch these so content is visible and static in the editor.

## Existing hydration errors

N/A — no framework islands, nothing hydrates. Plain inline scripts only.

## Markdown-extension syntax

Plugins: smartypants (rewrites quotes/dashes — no new syntax), rehypeSmallCaps (no new syntax). Grep of `src/content/posts`: footnotes 0, `$$` 0, citations 0, alerts 0, escaped `$` 0, `&dollar;` 0; one post contains a single literal `$` (no inline-math pair). No action needed. Note: authors typing `--`/`---` get en/em dashes from smartypants — fine in the Content Editor.

## Sizing

- Total pages: **68** — 28 static routes (27 excluding 404) + 40 posts; hubs/blog index counted as static routes (threshold >30: **tripped**)
- Hardcoded → YAML conversions (census rows → page builder / fixed-schema / `pages` default): home, why-comet, carriers, contact, get-a-quote, atlanta, services hub, industries hub, blog hero (9) + 12 services + 4 industries + privacy, terms (2) = **27** (threshold >15: **tripped**)
- Distinct collections: posts, pages, services, industries = **4** (+ data files site/navigation/footer/cta, not collections) (threshold >5: ok)
- Tripped 2/3 → `.cloudcannon/migration/plan.md` written.

## Decisions and why

- **D1 — Production stays on Vercel; CloudCannon builds for editing only.** `build.output_path: .vercel/output/static`, install `pnpm i`, build `pnpm build`, env `PUBLIC_EDITOR_BUILD=true`. Headers/redirects stay in `vercel.json`; no `routing.json`. Why: repo, brief and adapter all say so.
- **D2 — Skill-default classification adopted (census above):** one `pages` collection (page-builder schema for home/why-comet/carriers/contact/get-a-quote/atlanta/hubs/blog hero, `default` schema for privacy/terms); fixed-schema `services` (12) and `industries` (4) collections; `posts` unchanged; 404 hardcoded. Why: skill rules — page builder is the default for project-owned unique pages with 2+ sections; sibling pages on one layout are a fixed-schema collection; "if an editor can see it, they must be able to edit it" rules out leaving TS-held copy developer-only. **This requires rewriting existing routes — flagged as a BLOCKING question (Q0) to the orchestrator.**
- **D3 — Keep every existing route file and URL; they become thin readers.** `src/pages/services/<slug>.astro` etc. stay (dedicated routes beat a catch-all; URLs, sitemap, OG, redirects unchanged) and read their entry with `getEntry`. Why: zero URL/SEO risk on the production site and CLAUDE.md's route rules.
- **D4 — TS singletons stay as the import surface; their data moves behind them.** `site.ts`, `services.ts`, `nav.ts` keep their exported names/types so the ~30 consumers don't change. Their literal data moves to editable files: `site`/`navigation`/`footer`/`cta` as JSON data files the singletons import synchronously; `SERVICES`/`INDUSTRIES` built from the `services`/`industries` content entries (Phase 3 chooses between `import.meta.glob(..., {eager:true})` over the entry files — sync, keeps call sites — and making consumers async via `getCollection`; default: sync glob/JSON so nav/footer/OG registry need no async refactor). `SITE.url` stays in code (CLAUDE.md's canonical-host chain: astro.config, scripts, robots.txt). Why: CLAUDE.md "change the singletons, not the pages" + minimal blast radius.
- **D5 — Copy stored as plain text; acronym small-caps stay a render concern** (`Caps` / rehype). Why: CLAUDE.md voice rule; avoids red-outlined custom HTML in rich text.
- **D6 — Blog posts:** keep folder, filenames, schema field names (autogen contract). CC URL `/blog/[slug]` (no trailing slash). `heroImage` uploads co-located with posts.
- **D7 — Images stay in `src/assets/photos/`** via `photos.ts`; editors pick a photo key (select) rather than uploading into `public/`. Why: `astro:assets` optimization and the adapter `widths` rules in CLAUDE.md.
- **D8 — Quote form keeps its Vercel backend;** editor build renders the form and skips submission under `window.inEditorMode`.
- **D9 — Sanity scaffold untouched.**

## Open questions (default taken)

- **Q0 (BLOCKING, raised to orchestrator)** — Adopt the skill-default structure (D2–D4: new `pages`/`services`/`industries` content, ~27 route files rewritten as readers, section components refactored to props, singleton data moved to data files/collections) vs. a lighter option. See return message / `plan.md`. *No default taken — Phase 2 waits.*
- **Q1** — Is the Sanity Phase-2 plan abandoned in favour of CloudCannon? Default: yes for editing; `sanity/` left in place untouched.
- **Q2** — Should editors be able to create new pages from the CMS (requires a prerendered catch-all `src/pages/[...slug].astro` that publishes to production, enters the sitemap, and needs an OG-card fallback)? Default: yes, page-builder + `default` schemas on the Add button; one-off pages (home, contact, get-a-quote, hubs, blog) off it.
- **Q3** — Should editors be able to add new services/industries from the CMS (new entry ⇒ new URL, mega-menu slot, OG card, photo, animation)? Default: editable but **not creatable** in Phase 1 of the migration (route files stay per-slug); adding one stays a developer task.
- **Q4** — `Testimonials.astro` is unused: make it a block anyway? Default: yes, available as a block with its quotes in a `testimonials` data file, not placed on any page.
- **Q5** — Remove the stray tracked `package-lock.json`? Default: leave it; pin `pnpm i` in CloudCannon build settings.
- **Q6** — The CloudCannon preview URL is not covered by the Vercel `X-Robots-Tag: noindex` header. Default: accept (CloudCannon preview sites are not public-indexed by default); revisit in Phase 5.
- **Q7** — Node version for CloudCannon builds. Default: Node 22 (no `.nvmrc`; `@types/node ^22`).
- **Q8** — `locations/atlanta` as a page-builder page vs. a `locations` collection. Default: page builder (only one location exists).

## User answers (recorded by orchestrator, 2026-12-16)

- **Q0** — Full structure (option A, skill default): pages collection with page builder, `services` + `industries` collections, singleton copy to data files.
- **Q2** — Yes: editors may create new pages (prerendered catch-all route with OG-card fallback; one-off pages not on the Add button).
- **Q3** — Services/industries editable but not creatable.
- Q1, Q4–Q8 — defaults taken as written above.

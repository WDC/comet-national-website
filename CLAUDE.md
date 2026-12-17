# Comet National — working notes for Claude

Marketing site for Comet National (freight brokerage, Atlanta, since 1995).
Astro 5 + Tailwind 4, deployed on Vercel; content is edited in CloudCannon, which
commits to this repo. `PLAN.md` and `BUILD_PLAN.md` hold the original strategy
and phase plan; this file is the operating manual.

## Commands

```bash
pnpm dev                # local dev server
pnpm build              # production build (writes dist/ and .vercel/output/)
pnpm check              # astro check — types + template diagnostics
pnpm prerender:verify   # every .astro route opts into static prerendering
pnpm sitemap:verify     # run AFTER a build: /sitemap.xml exists and lists every page
pnpm redirects:build    # migration/redirects.csv → vercel.json redirects block
pnpm redirects:verify   # legacy-host redirect coverage
PUBLIC_EDITOR_BUILD=true pnpm build   # the CloudCannon editor build (see § CloudCannon)
npx @cloudcannon/cli validate .       # cloudcannon.config.yml + schemas
```

There is no CI workflow. Before pushing anything that touches routes, run:
`pnpm check && pnpm prerender:verify && pnpm build && pnpm sitemap:verify`.
Touching content, schemas or `cloudcannon.config.yml`? Add
`npx @cloudcannon/cli validate .`. End on a plain `pnpm build` so the tree holds
a production build, not an editor one.

## Layout

```
src/pages/          file-based routes; every .astro page sets `prerender = true`
src/layouts/        BaseLayout, BlogPostLayout, ServicePillarLayout, IndustryLayout
src/components/     layout/ ui/ seo/ animations/, plus the content renderers:
                    sections/ (page-builder blocks), service-blocks/, industry/, page/
src/content/        collections (Zod schemas in src/content.config.ts):
                    pages/ services/ industries/ posts/
src/data/           site, navigation, footer, layouts, process, testimonials,
                    photos, post-tags, post-categories — JSON, editable in CloudCannon
src/lib/            data + logic singletons (see below)
src/cloudcannon/    Visual Editor plumbing — editor build only (see § CloudCannon)
src/styles/         tokens.css, base.css, fonts.css, motion.css, flourish.css
public/             fonts, logos, icons, robots.txt — copied verbatim
scripts/            build + verification scripts (tsx)
sanity/             unused CMS studio scaffold (CloudCannon edits the site)
migration/          legacy-host redirect source data
cloudcannon.config.yml, .cloudcannon/   CMS config, schemas, editor README,
                    migration notes (.cloudcannon/migration/*.md)
```

Path aliases (tsconfig): `@/*`, `@components/*`, `@layouts/*`, `@lib/*`,
`@styles/*`, `@content/*`. Use them; relative `../../` imports are the exception.

### Data singletons — change the data, not the pages

The singletons in `src/lib` are the **import surface**; the values behind them
live in editable files (`src/data/*.json`, `src/content/*`), which editors change
in CloudCannon. Change copy there; change a singleton only for shape or logic.
They stay synchronous (JSON imports and eager `import.meta.glob`), so module-scope
consumers — nav, footer, OG registry, JSON-LD — never go async.

- `src/lib/site.ts` — `SITE` = `url` + `src/data/site.json` (NAP, phone, brand
  strings, hours, socials). One source of truth. `SITE.url` stays in code:
  `https://www.cometnational.com` — **www is the canonical host**; the apex 301s
  to it. `astro.config.mjs` mirrors the same string (config can't import the TS
  singleton); `scripts/*` and `vercel.json` derive from `SITE.url`. `site.ts`
  imports the JSON by relative path because the tsx scripts import it.
- `src/lib/services.ts` — `SERVICES` / `INDUSTRIES` built from the
  `src/content/services/*.md` and `src/content/industries/*.md` front matter
  (sorted by `order`). Feeds the service and industry pages, the mega-menu
  (`src/lib/nav.ts`, labels from `navigation.json`), footer, and the OG card
  registry. Editors can edit services and industries but not create them; a new
  mode is a developer task: a content entry, a route file
  (`src/pages/services/<slug>.astro`, which slots the hero-art scene), and a
  `photos.json` entry whose `id` is the slug.
- `src/data/layouts.json` — shared chrome of the service/industry/post layouts
  (fixed headings, category closers, spec strip, "or call"); `process.json` —
  the three How it works steps everywhere they appear.
- `src/lib/og/pages.ts` — per-page OG card registry rendered at `/og/<key>.png`.
  Static cards read their headline from the page entry.
- `src/lib/seo.ts` / `src/lib/schema.ts` — canonical URLs, robots, JSON-LD.

Duplicating a phone number, service blurb, or nav label into a page is a bug —
including into a page's content file. Blocks that show phone/email/address read
`site.json`; a page `description` can use `{phone}` / `{email}` tokens.

### Pages and the page builder

Every marketing and legal page is an entry in `src/content/pages/` (`index.md`
is `/`, `locations/atlanta.md` is `/locations/atlanta`). `_schema: page_builder`
entries hold a `content_blocks` list; `default` entries (privacy, terms) are a
Markdown body. Each block is one component in `src/components/sections/`, keyed
by `_type` in `sections/index.ts`, with its CloudCannon structure co-located as
`<Name>.cloudcannon.structure-value.yml`; `PageBlocks.astro` dispatches.
Service bodies work the same way with their own four blocks in
`src/components/service-blocks/`. A new block type needs all four: component,
structure-value file, a member of the `_type` union in `content.config.ts`, and
the map entry (which also registers it with the Visual Editor). Components read
optional fields with `??` / `||` in the body — never destructuring defaults;
CloudCannon writes empty fields as `null`.

The existing route files are thin readers — `<PageView id look />`,
`<ServicePage slug>`, `<IndustryPage slug>` — that keep the URL, the hero-art
scene and the page's `look` (per-page presentation, in code, invisible to
editors). Pages editors add in CloudCannon have no route file: the catch-all
`src/pages/[...slug].astro` builds them. It is prerendered like every other
route, so new pages ship as static HTML, land in the sitemap, and get an OG card
at `/og/page-<id>.png` (slashes become `-`) automatically. It skips any id that
has a route file of its own (read from `src/pages` at build time) and fails the
build on ids under `blog/`, `og/`, `api/`.

## Rendering model — read before touching routes

`astro.config.mjs` sets `output: "server"` with the Vercel adapter, but the site
is effectively static: **every `.astro` route carries `export const prerender = true`**
as its first line. Only `src/pages/api/quote.ts` is SSR (`prerender = false`).

This matters because only prerendered routes emit static HTML, and **only static
HTML lands in the sitemap**. A page that forgets the flag builds fine, renders
fine, and is silently invisible to search. `pnpm prerender:verify` fails the
build on that; keep it that way.

Also site-wide: `trailingSlash: "never"` (canonical URLs have no trailing slash)
and `build.format: "directory"`. `vercel.json` sets `trailingSlash: false` so
Vercel 308s `/services/` → `/services` instead of serving both.

## Sitemap — keep this current as pages change

**How it works.** `@astrojs/sitemap` runs at build time and writes
`sitemap-index.xml` (an index) plus `sitemap-0.xml` (the URL set) into
`dist/client`, which the adapter copies to `.vercel/output/static`. It does
**not** write `/sitemap.xml` — the path crawlers, Search Console, and people
actually try first, which is why that URL used to 404.

`src/lib/sitemap-alias.ts` closes that gap: a small integration whose
`astro:build:done` hook copies the generated index to `sitemap.xml`, so the
alias is a real static file served by Vercel's filesystem handler. It is
registered **after** `sitemap()` in `astro.config.mjs` — hooks run in
declaration order and it reads what `sitemap()` writes. Do not reorder them.
A file alias is deliberate over a `vercel.json` rewrite: the adapter's generated
routes end in a catch-all to `/404.html`, so file-first is the safe path.

What ships, and what each URL is for:

| URL | What it is |
| --- | --- |
| `/sitemap.xml` | The canonical entry point. Copy of the index. Listed in `robots.txt`. |
| `/sitemap-index.xml` | Same content, original name. Kept so old submissions keep resolving. |
| `/sitemap-0.xml` | The URL set. A second file appears only past 45,000 URLs. |

`public/robots.txt` points at `https://www.cometnational.com/sitemap.xml`. If
`SITE.url` ever changes, that absolute URL and `astro.config.mjs`'s `site` both
have to move with it.

**When you add, rename, or remove a page — every time:**

A page added in CloudCannon goes through the catch-all and needs none of steps
1 and 4. Renaming or deleting an existing page's file in CloudCannon still needs
step 3.

1. Give the new `.astro` route `export const prerender = true` on line 1.
2. `pnpm build && pnpm sitemap:verify`. The guard fails if a built page is
   missing from the sitemap, if a sitemap URL has no page behind it, or if
   `/sitemap.xml` didn't make it into the deploy artifact.
3. Renamed or removed a live URL? Add a 301 to `vercel.json` (via
   `migration/redirects.csv` + `pnpm redirects:build`) so the old path doesn't
   become a 404 in someone's index.
4. New top-level marketing page? It probably also wants an OG card entry in
   `src/lib/og/pages.ts` and a nav slot via `src/lib/services.ts` / `nav.ts`.

No global `lastmod` is emitted, on purpose: stamping every URL with the build
time tells crawlers the whole site changed on every deploy. Blog posts are the
exception — `src/lib/sitemap-lastmod.ts` stamps each `/blog/<slug>` with the
post's publish date (or `updatedDate` from frontmatter) via the sitemap
`serialize` hook. Don't add a build-time one for marketing pages.

`/404` is excluded automatically. Non-HTML endpoints (`/og/*.png`,
`/blog/rss.xml`, `/api/quote`) are correctly absent — the sitemap is for
indexable pages.

## Photography

Photos live in `src/assets/photos/` and are registered in `src/data/photos.json`
(`id`, `name`, `src`, `alt`, `credit`, `focus`); `src/lib/photos.ts` resolves
`src` to the import and `getPhoto()` fails the build on an unknown id. Blocks
select a photo by `id`. Every image today is Unsplash stock (free for commercial
use, credited in the registry) standing in for real fleet and dock photography —
swap the file, update the entry (in CloudCannon or the JSON), done. Two components
render them through `astro:assets` so the Vercel image service serves
responsive AVIF/WebP:

- `<HeroPhoto photo tone wash grid />` — background layer for a hero. Goes in
  as the **first child** of a `position: relative; overflow: hidden` hero and
  sits at z-index 0 under the hero's `z-index: 1` content. `tone="dark"` for
  pine heroes (`grid` re-draws the drafting grid), `tone="light"` for cream.
  `wash` names the copy side (`left` default, `right` on industry pages, `top`
  for the centered "managed" service hero).
- `<PhotoBand photo caption />` — full-bleed editorial band (homepage).

`widths` on those `<Image>`s must come from the Vercel adapter's
`imagesConfig.sizes` (640 · 750 · 828 · 1080 · 1200 · 1920 · 2048 · 3840);
other values are silently dropped from the srcset. Keep sources ≤ 2000px on
the long edge and re-encode at q80 (see `scripts/` history) so the repo stays
lean.

## Blog posts

Markdown in `src/content/posts/<YYYY-MM-DD>-<slug>.md`; frontmatter is validated
by the Zod schema in `src/content.config.ts` (`title`, `summary`,
`publishedDate` required; `draft: true` hides a post). The slug is the filename,
so the date prefix is part of the public URL — renaming a published post needs a
redirect. Posts get an auto-generated OG card at `/blog/<slug>/og.png` and feed
`/blog/rss.xml`. Body Markdown runs through smartypants and the small-caps
rehype plugin, so write plain `LTL` and let the build style it.

The frontmatter field names are also the contract of the external blog-autogen
pipeline that writes into the same folder: don't rename them. The CloudCannon
post schema lists only the seven keys every post uses (`heroImage`,
`updatedDate` and co. stay out of it — an editor save would write them as
`null`, which `image()` rejects and `coerce.date()` turns into 1970).

## Content and voice

Plain, concrete, operator-to-operator. No hype, no invented statistics, no
capabilities the company hasn't confirmed. Acronyms use the `<Caps>` component
(or plain text in Markdown, handled by the rehype plugin). Em dashes are real
em dashes in `.astro` copy.

## CloudCannon

CloudCannon is the editing layer; Vercel stays the production host. The
CloudCannon agent skills are vendored in `.claude/skills/` (see its README for
the upstream commit) — use `migrate-to-cloudcannon` for the onboarding work.

CloudCannon site settings (Site Settings → Build):

| Setting | Value |
| --- | --- |
| SSG | Astro |
| Install command | `npx pnpm@11.0.8 install --frozen-lockfile` |
| Build command | `pnpm build` |
| Output path | `.vercel/output/static` |
| Node version | `22` (pnpm 11 needs ≥ 22.13) |
| Env var | `PUBLIC_EDITOR_BUILD=true` |

The output path is the Vercel adapter's static folder, not `dist`. Only
prerendered pages exist there, which is one more reason every editable route
keeps `prerender = true`. `PUBLIC_EDITOR_BUILD` switches off the Vercel image
service and analytics in `astro.config.mjs`, because `/_vercel/*` URLs 404
outside Vercel; never set it on Vercel. Keep the pnpm pin in the install
command in step with `packageManager` in `package.json`. The quote form's
`/api/quote` is SSR and does not run in CloudCannon's preview — SES secrets
stay on Vercel only; on the editor build the form never submits.

The editor build is served on CloudCannon's own preview domain, which
`vercel.json`'s noindex header doesn't reach, so `src/lib/seo.ts` emits
`noindex,nofollow` on every page of it. `robots.txt` stays crawlable on purpose:
a crawler has to fetch a page to see the noindex.

### Editor build rules — production must stay byte-identical

Everything the Visual Editor needs is gated on one build-time constant,
`editorBuild` (`src/lib/editor-build.ts`, from `PUBLIC_EDITOR_BUILD`), so the
production HTML, CSS and JS on Vercel are byte-for-byte what they would be
without CloudCannon. Prove it after any template change: build production
before and after and `diff -r .vercel/output/static` — the diff must be empty
(or explained). Count regions on the editor build, never on production.

- **Region attributes** go through `edit()` (`src/cloudcannon/editable.ts`):
  `<h2 data-editable={edit("text")} data-prop={edit("heading")}>`. `edit()` is
  `undefined` on production, and Astro drops the attribute. Paths:
  relative keys, `@data[<file>].path` (`dataPath()`), `@file[/src/content/…].path`
  (`filePath()`), `@content`.
- **No attribute spreads** (`{...attrs}`) on elements of a component with a
  scoped `<style>` — Astro then adds an `astro-<hash>` class in every build.
- **Wrapper hosts** for text without its own element: `<EditableText>`,
  `<EditableComponent>`, or `<Caps prop>`; all render just their content on
  production. `<template>` blueprints sit inside `{editorBuild && (…)}`.
- **Styled components that are the first module of their CSS chunk**
  (`ServiceText`, `HowItWorksFlow`, `IndustryPage`) read
  `import.meta.env.PUBLIC_EDITOR_BUILD` inline instead of importing the
  helpers — one extra import reorders production stylesheets.
- **Re-rendered components** are listed in `src/cloudcannon/componentMap.ts`
  (it spreads the page- and service-block maps, keys = `_type`);
  `registerComponents.ts` registers them and loads only in the Visual Editor,
  behind `editorBuild && window.inEditorMode` in `BaseLayout`. A registered
  component may read nothing from `Astro.*` beyond props/slots/request — no
  `getCollection()` in the browser (pass data as `data-literal-*` instead).
- **Click guards.** Header accordions/drawer links and FAQ `<summary>`s ignore
  clicks that land on a text region in the editor (`editClick` flag in
  `Header.astro`, an editor-only inline script for FAQs). Any new handler
  around editable text needs the same guard.
- **Load-time motion** is already static in the editor: no `html.js` flag,
  `bootMotion()` reveals everything, GSAP scenes paint their reduced-motion end
  state and repaint after a re-render. `src/cloudcannon/editor.css` is the
  backstop.

Why each rule exists, the region census and every open decision are in
`.cloudcannon/migration/` (`audit`, `configuration`, `content`,
`visual-editing`, `build`). Editor-facing help is `.cloudcannon/README.md`.

## Deploy notes

- `vercel.json` holds legacy-host redirects (flatbedltl.com, transload911.com,
  apex → www), `trailingSlash: false`, security/cache headers, and an
  `X-Robots-Tag: noindex` header for the staging hosts (`comet.delcoe.com`,
  `*.vercel.app`). Edit `migration/redirects.csv` and run `pnpm redirects:build`
  rather than hand-editing — the generator expands each legacy host into
  apex + www twins and each literal path into slash/no-slash twins.
- Domain cutover steps (Vercel domains, Search Console, DNS) live in
  `docs/cutover-runbook.md`.
- The quote form posts to `POST /api/quote` and sends via AWS SES. Credentials
  use `SES_*` names because Vercel reserves `AWS_*`. See `README.md` and
  `.env.example`.
- Sanity is scaffolded but not driving the site; CloudCannon took over editing
  (the singletons now read repo files). `sanity/` is left untouched.

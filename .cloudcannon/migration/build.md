# Phase 5 — Build and test (chunk 10)

Scope: plan.md chunk 10 — reproduce CloudCannon's build, prove the production build is
unchanged, work through `migrate-to-cloudcannon/build.md` + `astro/build.md`, make the
editor preview non-indexable, bring `CLAUDE.md` up to date, and hand off.

## Files

| File | Change |
| --- | --- |
| `src/lib/seo.ts` | Editor build (`editorBuild`) emits `<meta name="robots" content="noindex,nofollow">` on every page. Production unchanged (D10-1) |
| `CLAUDE.md` | Post-migration structure: Commands (editor build, `validate`), Layout (`src/content/*`, `src/data/`, `src/cloudcannon/`, `.cloudcannon/`), Data singletons (data files and entries behind the singletons; how to add a service), new § Pages and the page builder (blocks, thin routes, catch-all, OG fallback), sitemap steps for CMS-made pages, Photography (`photos.json`), Blog posts (autogen contract, schema keys), § CloudCannon (preview noindex, new § Editor build rules), Sanity note |
| `.cloudcannon/migration/visual-editing.md` | Chunk 9 "not wired" table: `page_hero.watermark` row (the "1995" on `/why-comet` and the other hubs' watermarks) |
| `.cloudcannon/migration/build.md` | This file |

## Results

### CloudCannon build, reproduced

Fresh `git clone` of HEAD (+ this chunk's working-tree diff for the final run) in the
scratchpad, no `node_modules`, empty pnpm store (`--store-dir` inside the scratch
folder), Node 22.23.5, `PUBLIC_EDITOR_BUILD=true`, commands exactly as
`.cloudcannon/initial-site-settings.json`:

| Step | Result | Time |
| --- | --- | --- |
| `npx pnpm@11.0.8 install --frozen-lockfile` | pass, lockfile accepted, `esbuild`/`sharp` build scripts run (approved in `pnpm-workspace.yaml`), no peer warnings | 4 s (this machine has a warm network cache; expect longer on CloudCannon) |
| `pnpm build` | pass, no warnings | 19–23 s (images are optimised with sharp at build time on the editor build: 89 variants, ~7 s) |
| Output `.vercel/output/static` | 67 `index.html` pages + `404.html`; `sitemap.xml`, `sitemap-index.xml`, `sitemap-0.xml` (67 URLs); `robots.txt`; 27 `/og/*.png`; 40 `/blog/<slug>/og.png`; `blog/rss.xml`; `registerComponents.*.js` | — |

The clone's editor build equals the main tree's editor build except the editor-only
registration chunk's minified variable names (and so its hash and the one script
reference per page): the chunk's module order depends on the checkout path. No
production file is affected (next table).

### Production parity

| Check | Result |
| --- | --- |
| Production build in the clone (no flag) vs main tree production build | `diff -r .vercel/output/static` **empty** |
| Main tree production build after this chunk's `seo.ts` change vs before | `diff -r` **empty** — byte-identical, `_astro/` included |
| Production grep for `data-editable`, `editable-text`, `cms-editor-active`, `registerAstroComponent`, `cc_components`, `editable-regions` | 0 hits; no `registerComponents` chunk |
| Production robots | `index,follow,max-image-preview:large`; `/404` `noindex,follow` (unchanged) |

### Checklists (`build.md` + `astro/build.md`)

- [x] **Full build after clearing caches** — `rm -rf dist .vercel .astro` before every build; clean clone for the CloudCannon run.
- [x] **Frozen install** from an empty store with the pinned pnpm 11.0.8.
- [x] **registerComponents bundled in the editor build only** — `_astro/registerComponents.*.js` in the editor output, absent from production. 29 components registered (`window.cc_components`) in the editor.
- [x] **Regions in the output** (editor build, `data-editable=` + `<editable-text>`, header and footer included): `/` 267 + 62, `/why-comet` 211 + 29, `/services/flatbed-ltl` 241 + 43, `/industries/construction` 215 + 46, `/blog` 229 + 26, `/privacy` 149 + 30, a post 154 + 27. Site total 13,945 (`text` 9,705, `array` 507, `array-item` 1,670). No `image` regions — photos are a select of `photos.json` ids (configuration D8), edited in the sidebar.
- [x] **Config validates** — `npx @cloudcannon/cli validate .` passes (config, 5 schemas, 27 structure values, initial site settings).
- [x] **Collection URLs match the build** — scripted over all 67 collection files (11 pages, 12 services, 4 industries, 40 posts): computed URL → `<url>/index.html` exists for every one.
- [x] **Schema keys resolve** — every file's `_schema` (or `default`) is a key of its collection's `schemas`.
- [x] **Schema round-trip** — no file is missing a key of its schema file, and no `content_blocks` item is missing a key of its structure value (scripted, 0 problems), so the backup/fill/compare step is not needed.
- [x] **Search index** — N/A (no Pagefind or other indexer).
- [x] **`prose` typography audit** — `class="prose"` on `TextPage`, `RichText`, `BlogPostLayout`. It is the site's own `.prose` rule in `src/styles/base.css` (present before the migration), not `@tailwindcss/typography`; no plugin needed. Rendering already proven 0.000 % (content.md chunk 6).
- [x] **No hydration errors** — no framework islands (audit). Console checked anyway: editor build served statically, Playwright Chromium, 11 pages (home; `/why-comet` page builder; `/get-a-quote` form + insets; `/privacy` text page; `/services/flatbed-ltl`, `/services/freight-brokerage`, `/services/warehousing-fulfillment` — the trailer, managed and facility hero flavours; `/industries/construction`; `/blog`; a post; `404`) × 1280/390 px × (plain preview, `window.inEditorMode` + `cms-editor-active` injected) = 44 loads: **0 console errors/warnings, 0 page errors, 0 failed requests**. In the editor: no `html.js`, 29 registered components; in the plain preview: no registration chunk. Every page carries `noindex,nofollow`.
- [x] **Final gate on the main tree** — `pnpm check` (0 errors, 4 pre-existing `is:inline` hints) → `pnpm prerender:verify` (30/30) → `rm -rf dist .vercel .astro && pnpm build` → `pnpm sitemap:verify` (67/67) → `npx @cloudcannon/cli validate .` all pass. The tree ends on a production build.
- [ ] **Hand off** — below; the orchestrator closes with the user.

Not re-run here: `pnpm redirects:verify` (needs live hosts — content.md chunk 6 OQ1).

## Decisions and why

- **D10-1 — The editor build is `noindex,nofollow` on every page, via `seo.ts`'s `robots`.** The editor build used to emit `index,follow,max-image-preview:large`. CloudCannon serves it on its own preview domain, where `vercel.json`'s `X-Robots-Tag` never applies, and its canonical tags point at www — a crawler that found the preview would see a full duplicate site. `editorBuild` is a build-time constant, so production HTML is byte-identical (checked). `nofollow` too: nothing on a preview copy should pass signals.
- **D10-2 — The editor build's `robots.txt` and sitemap stay as they are.** A `Disallow: /` would stop crawlers fetching pages, so they would never see the noindex, and a linked preview URL could still be indexed as a bare URL; Google's guidance is noindex *without* a robots block. The sitemap and `robots.txt` list only `https://www.cometnational.com/…` URLs, so they point crawlers at production, not the preview. Changing them would also need a build step that differs per build (the sitemap/robots are static files). Non-HTML files on the preview (OG PNGs, RSS) carry no robots signal; accepted (open question 41).
- **D10-3 — CLAUDE.md edited in place.** Each section that the migration made wrong was rewritten where it stood (singletons, layout, photos, blog, sitemap steps, CloudCannon); one new section (Pages and the page builder) and one new subsection (Editor build rules) where no existing section fit. The migration notes are referenced, not copied.

## CloudCannon-side verification (for the user)

Agents don't test in CloudCannon. Checks already run here (don't repeat): CloudCannon's
install + build commands from an empty store, production byte-identical, config
validation, collection URLs vs build, console on 11 pages with and without the editor
flag.

**1. Create the site** — CloudCannon → Add site → connect GitHub `WDC/comet-national-website`,
the branch Vercel deploys to production (after this work is merged). `.cloudcannon/initial-site-settings.json`
is read only at creation; confirm in Site Settings → Build:

| Setting | Value |
| --- | --- |
| SSG | Astro |
| Install command | `npx pnpm@11.0.8 install --frozen-lockfile` |
| Build command | `pnpm build` |
| Output path | `.vercel/output/static` |
| Node version | `22` |
| Environment variable | `PUBLIC_EDITOR_BUILD` = `true` |

The first build should finish with 67 pages. If it fails, send the build log's last ~30 lines.

**2. Visual Editor** (CloudCannon is for editing only: its preview shows unoptimised
images and the quote form doesn't send):

- **Home `/`**: edit the hero headline (keeps the accent colour), add/remove a hero spec chip, edit a trust-strip client, a stat label; in the sidebar add a section, reorder two, delete it again.
- **`/why-comet`**: edit the hero lede and a value card; change the "1995" watermark and a multi-line heading (e.g. "Six words. Everything we do.") in the sidebar — the section should update at once.
- **`/services/flatbed-ltl`**: hero title and equity line, one FAQ question and answer (the accordion should not toggle while you type), a row in the cost comparison table; change **Related services** in the sidebar.
- **`/industries/construction`**: add, edit and remove a challenge; edit a cargo example.
- **`/contact`** or **`/get-a-quote`**: hero text and the contact/quote panel inside the hero; press the form's submit button — a notice should appear and nothing sends.
- **A blog post**: edit a paragraph of the body in the Visual Editor, then a word in the Content Editor.
- **`/privacy`**: a word in the body (Content Editor).
- **Header and footer** (any page): a menu label in the open mega-menu or the mobile drawer, a footer link label, the footer phone.
- **Site settings** (Data Editor): change the phone; it should show in header, footer and contact blocks after the build.
- **Add a page**: + Add → Page, give it a title and two sections, save; after the build it previews at its own URL. Delete it afterwards.

**3. Save to git** — after each save, check the commit on GitHub: only the intended file
changed (`src/content/…` for page/service/industry/post text, `src/data/navigation.json`,
`footer.json`, `site.json` for header/footer/settings, `src/data/layouts.json` for the
service closers and post CTA), and a one-word body edit on a post shows as a one-word
diff (no reflowed lines, no added `null` keys).

**4. Vercel after a CloudCannon commit** — the commit should trigger a Vercel production
deploy that succeeds and shows the edit on www.cometnational.com. View source on the
CloudCannon preview URL: `<meta name="robots" content="noindex,nofollow">`; on
www.cometnational.com: `index,follow,max-image-preview:large`.

**What to send back:** the page URL and what you clicked when something misbehaved, a
screenshot or short description of what differs, and the build log snippet if a
CloudCannon or Vercel build failed.

## Open questions — all phases (default taken)

Answered by the user already: audit Q0 (full structure), Q2 (editors create pages), Q3
(services/industries editable, not creatable), content C5 OQ1 (legal pages keep the
Markdown pipeline).

| # | Source | Question | Default taken |
| --- | --- | --- | --- |
| 1 | audit Q1 | Sanity plan abandoned for CloudCannon? | Yes for editing; `sanity/` left untouched (CLAUDE.md now says so) |
| 2 | audit Q4 | Unused `Testimonials` as a block? | Available as a block, on no page |
| 3 | audit Q5 / VE7 OQ5 | Remove stray `package-lock.json` (stale, lacks editable-regions)? | Leave; both hosts install with pnpm |
| 4 | audit Q6 | CloudCannon preview not covered by Vercel's noindex | **Resolved here** — editor build emits `noindex,nofollow` (D10-1) |
| 5 | audit Q7 | Node version | 22 |
| 6 | audit Q8 | Atlanta as page vs `locations` collection | Page builder until a 2nd location |
| 7 | config OQ1 | Legal pages' inline contact sentence | Written literally; contact block from `site.json` |
| 8 | config OQ2 | Locality strings ("Lilburn, GA", "US + Canada") in copy | Literal text |
| 9 | config OQ3 | Expose post hero image / updated date fields? | No (needs Zod to accept `null`) |
| 10 | config OQ4 | Autogen pipeline tags not added to `post-tags.json` | Accept; values still show |
| 11 | config OQ5 | Editors can add photos | Yes; unused until selected |
| 12 | config OQ6 | Service `category` editable (changes hero, menu group, closer) | Editable |
| 13 | content C2 OQ1 | Interpolated layout strings ("Services we recombine for …") | Stay in code |
| 14 | content C2 OQ2 | Footer PLACEHOLDER box stays until a developer removes it | Accept (pre-launch dev task) |
| 15 | content C2 OQ3 / C3 OQ5 | CLAUDE.md wording for singletons / adding a mode | **Resolved here** (CLAUDE.md updated) |
| 16 | content C2 OQ4 | Spec-strip acronym `title`s in a code map | Accept |
| 17 | content C3 OQ1 / C4 OQ2 / C5 OQ2 | Per-page `look` / `headingWidth` invisible to editors | Accept; new pages get default styling |
| 18 | content C3 OQ2 | "HOS" / "RGN" rendering fixes | Accept as fixes |
| 19 | content C3 OQ3 | `animation` record-only | Hidden input |
| 20 | content C3 OQ4 / C4 OQ3 | `look` / `headingWidth` in re-renders | **Resolved** in chunks 8–9 (`data-literal-look`; industry sections aren't re-rendered) |
| 21 | content C3 OQ6 / C5-6 | All block CSS ships on every page of its kind | Accept |
| 22 | content C4 OQ1 | Why-Comet industry paragraph not small-capped | Keep (identical output) |
| 23 | content C4 OQ4 | `IndustryPage` in `src/components/industry/` | Keep |
| 24 | content C5 OQ3 | `blockMarkdown` has no backslash escapes | Accept |
| 25 | content C5 OQ5 | Catch-all fails the build on reserved prefixes | Keep |
| 26 | content C6 OQ1 | `redirects:verify` against staging | Run after the first preview deploy: `STAGING=<url> pnpm redirects:verify` |
| 27 | content C6 OQ2 | Pre-existing 1–2 px overflow at 390 px | Leave (not a regression) |
| 28 | VE7 OQ1 | Shared "Get a Quote"/"Call us" labels and logo lockup in code | Stay code |
| 29 | VE7 OQ2 / VE8 OQ1 | Services group labels and `Service · {category}` eyebrow in code | Stay code |
| 30 | VE7 OQ3 | Mega-menu regions need hover | Accept; mobile drawer is the easy path |
| 31 | VE7 OQ4 | Phone edited inline without `phoneE164` | Accept (input comment explains) |
| 32 | VE8 OQ2 | "Industries that buy it" edited on industry pages only | Accept |
| 33 | VE8 OQ3 | Shared `_type` namespace for service/page blocks | Distinct names (done) |
| 34 | VE8 OQ4 / VE9 OQ4 | 5 empty 1-byte JS stubs in production output | Accept |
| 35 | VE8 OQ5 | Emptied `relatedSlugs` shows an eyebrow until rebuild | Accept |
| 36 | VE9 OQ1 | Multi-line headings sidebar-only | Accept; user can check whether a text region keeps `\n` |
| 37 | VE9 OQ2 | Hero shell options on inset pages show after a build | Accept |
| 38 | VE9 OQ3 | Tickers static and wrapped in the editor | Accept |
| 39 | VE9 OQ5 | `testimonials` block untested on a page | Accept |
| 40 | VE9 OQ6 | Hero network label flashes `ATLANTA` before repaint | Accept |
| 41 | build (new) | Editor-build `robots.txt` / sitemap / non-HTML files not marked noindex on the preview | Leave as is (D10-2); alternative: a `.cloudcannon/routing.json` `X-Robots-Tag` header, if CloudCannon applies it to the preview domain |
| 42 | build (new) | Which branch CloudCannon connects to | The production branch Vercel deploys, after merge |
| 43 | build (new) | Editor registration chunk's minified names vary with checkout path | Accept (editor-only; production deterministic) |

Still open after defaults: 39 (#4, #15, #20 resolved here or earlier; #33 done). None blocking.

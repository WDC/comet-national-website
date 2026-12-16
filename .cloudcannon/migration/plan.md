# Migration plan

> Contingent on the answer to audit.md **Q0** (structure). This plan assumes the
> skill-default structure (audit.md D2–D4). If the lighter option is chosen, chunks
> 3–6 shrink to data-file + source-editable work and this plan is rewritten.

## Sizing

- Total pages: 68 (threshold >30: tripped)
- Hardcoded → YAML conversions: 27 (threshold >15: tripped)
- Distinct collections: 4 — posts, pages, services, industries (threshold >5: ok)
- Tripped: 2/3

## Shape

vertical — because: page-builder pages and two unique-shape sibling collections (services, industries) dominate; each unit has its own schema, block and visual-editing decisions.

## Chunks

Each row is one subagent dispatch, run in order. Phases 2 and 5 are one row each.

| #   | Scope | Phase | Inputs | Output |
| --- | ----- | ----- | ------ | ------ |
| 1   | All collections + data files + build settings (`cloudcannon.config.yml`, `.cloudcannon/initial-site-settings.json`, schemas, `_structures` for blocks) | 2 | audit.md, plan.md | configuration.md |
| 2   | Shared data: `site`, `navigation`, `footer`, `cta` (+ `testimonials`) data files behind the existing `site.ts`/`nav.ts` singletons; posts collection check (no file changes expected) | 3 | audit.md, plan.md, configuration.md | content.md (shared data + posts) |
| 3   | `services` collection: 12 entries from `SERVICES` + per-page body sections; `services.ts` rebuilt on the entries (sync); 12 route files become readers; `ServicePillarLayout` + OG registry + nav unchanged in output | 3 | + content.md | content.md (services) |
| 4   | `industries` collection: 4 entries from `INDUSTRIES` + headings; route files become readers (follows chunk 3's pattern) | 3 | + content.md | content.md (industries) |
| 5   | `pages` collection: block components given props; home, why-comet, carriers, contact, get-a-quote, atlanta, services/industries hubs, blog hero → page-builder entries; privacy, terms → `default` schema; catch-all `[...slug].astro` (prerender = true) if Q2 = yes | 3 | + content.md | content.md (pages) |
| 6   | Verify routes after Phase 3: `pnpm check && pnpm prerender:verify && pnpm build && pnpm sitemap:verify`; diff built HTML of all 68 pages against the pre-migration build | 3 | content.md | content.md (verification) |
| 7   | Visual editing — shared: `editableRegions()` integration, `registerComponents.ts`, load-time patches (reveal/GSAP/count-up/ticker), `Caps` handling, quote-form `inEditorMode` guard, header/footer `@data` regions | 4 | all notes | visual-editing.md (shared) |
| 8   | Visual editing — services + industries layouts and bodies | 4 | all notes | visual-editing.md (services, industries) |
| 9   | Visual editing — pages blocks + blog post layout (`@content`) | 4 | all notes | visual-editing.md (pages, posts) |
| 10  | Build and test (production Vercel build unchanged + CloudCannon editor build at `.vercel/output/static`) | 5 | all notes | build.md |

## Global decisions (set by the first chunk of each phase; later chunks follow them)

- Collection URL patterns: posts `/blog/[slug]`; services `/services/[slug]`; industries `/industries/[slug]`; pages `/[slug]` (`index` → `/`); no trailing slashes (`trailingSlash: "never"`).
- Shared structures (`_structures`): one block structure set for `content_blocks`, shared by `pages` and the services body; discriminator key chosen in chunk 1.
- Snippet configs: none needed (no MDX components, no shortcodes, no inline HTML in posts).
- Editable-regions setup (Astro): `editableRegions()` in `astro.config.mjs` (after the existing integrations; `sitemapAlias()` must stay after `sitemap()`), `src/cloudcannon/registerComponents.ts`, `componentMap.ts` — set in chunk 7.
- Production safety: every route keeps `export const prerender = true` on line 1; existing URLs unchanged; `vercel.json` untouched; `SITE.url` stays in code.

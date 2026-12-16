/**
 * Components the Visual Editor can re-render in the browser, keyed by the
 * `data-component` value their region carries. registerComponents.ts registers
 * every entry; nothing else should register components.
 *
 * The page-builder maps stay where the dispatchers read them —
 * `pageBlockComponents` (src/components/sections/index.ts, PageBlocks.astro)
 * and `serviceBlockComponents` (src/components/service-blocks/index.ts,
 * ServiceBlocks.astro) — and are spread in here, so each `_type` → component
 * mapping exists once. Registration keys must equal the `_type` values exactly.
 *
 * Everything listed here is bundled into the editor-only registration chunk
 * (and its CSS is linked on every page of the editor build), so add a
 * component only once its regions are wired and it has passed the checks in
 * .cloudcannon/migration/visual-editing.md § Shared (chunk 7) — no `Astro.*`
 * reads beyond props/slots/request, no `.svg` component imports, guards on
 * every optional field.
 *
 * Chunk 8 adds `...serviceBlockComponents` (+ any industry/service section
 * components); chunk 9 adds `...pageBlockComponents`. The site renders only
 * `.astro` components, so there is no React/Vue/Svelte map.
 */
export const astroComponents: Record<string, unknown> = {};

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
 * Chunk 8: the service-body blocks (`content_blocks` array items on service
 * pages) and the two lookup components placed with <EditableComponent> —
 * `service_related` (ServicePillarLayout, `relatedSlugs`) and
 * `industry_services` (IndustryLayout, `serviceSlugs`).
 *
 * Chunk 9: the 23 page-builder blocks (`content_blocks` array items on pages,
 * PageBlocks.astro). Their `_type` names don't overlap the service blocks'.
 * The site renders only `.astro` components, so there is no React/Vue/Svelte
 * map.
 */
import { serviceBlockComponents } from "@components/service-blocks/index";
import ServiceRelated from "@components/service-blocks/ServiceRelated.astro";
import IndustryServices from "@components/industry/IndustryServices.astro";
import { pageBlockComponents } from "@components/sections/index";

export const astroComponents: Record<string, unknown> = {
  ...serviceBlockComponents,
  service_related: ServiceRelated,
  industry_services: IndustryServices,
  ...pageBlockComponents,
};

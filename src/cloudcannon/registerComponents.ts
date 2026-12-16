/**
 * CloudCannon Visual Editor — component registration.
 *
 * Loaded only inside the Visual Editor on the editor build: BaseLayout's
 * script imports this file behind `editorBuild && window.inEditorMode`, and the
 * production bundle drops that branch (and this chunk) entirely.
 *
 * Registers every component in componentMap.ts so `<editable-component>`
 * regions and page-builder array items (`data-component="<_type>"`) can
 * re-render with the editor's live data.
 */
import { registerAstroComponent } from "@cloudcannon/editable-regions/astro";
import { astroComponents } from "./componentMap";

// Examples — uncomment/adapt as components are wired (prefer componentMap.ts):
//
// 1. Page-builder blocks: spread the dispatcher's map into componentMap.ts —
//    export const astroComponents = { ...pageBlockComponents };
//    Keys must equal the `_type` values the array items carry.
//
// 2. A one-off component, re-rendered from an <EditableComponent> region:
//    import IndustrySection from "@components/sections/IndustrySection.astro"; // illustrative
//    registerAstroComponent("industry-sections", IndustrySection);
//    // call site (src/cloudcannon/EditableComponent.astro):
//    // <EditableComponent name="industry-sections" prop="cargoSection">
//    //   <IndustrySection {...cargoSection} />
//    // </EditableComponent>
//
// 3. Framework components (React/Vue/Svelte) would use the matching
//    `@cloudcannon/editable-regions/<framework>` register function; this site
//    renders only .astro components, so none are registered.

for (const [key, component] of Object.entries(astroComponents)) {
  registerAstroComponent(key, component as Parameters<typeof registerAstroComponent>[1]);
}

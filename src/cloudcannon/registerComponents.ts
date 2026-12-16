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

for (const [key, component] of Object.entries(astroComponents)) {
  registerAstroComponent(key, component as Parameters<typeof registerAstroComponent>[1]);
}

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

// Every re-render resets the block's markup to the server render, inline
// styles included, so GSAP scenes inside it lose the static end state they
// painted on load (gsapMotion.ts keepStatic). The runtime applies the render
// right after this promise resolves; paint the scenes again just after.
type Renderer = (props: Record<string, unknown>) => Promise<HTMLElement>;
const renderers = (window as unknown as { cc_components?: Record<string, Renderer> }).cc_components;
let repaintQueued = false;
const queueRepaint = () => {
  if (repaintQueued) return;
  repaintQueued = true;
  setTimeout(() => {
    repaintQueued = false;
    (window as unknown as { __ccRepaintStatic?: () => void }).__ccRepaintStatic?.();
  }, 0);
};
for (const [key, render] of Object.entries(renderers ?? {})) {
  renderers![key] = async (props) => {
    const body = await render(props);
    queueRepaint();
    return body;
  };
}

// A page hero followed by inset blocks (contact cards, quote form, …) is two
// kinds of array item on the editor build: its copy column is the hero's item
// and each inset has its own item inside the hero's container (PageBlocks,
// PageHero `editorItem`). That copy item carries `data-literal-part="copy"`:
// render the whole hero as usual, then hand back only the copy column's
// contents, which is all the item holds. Every other page_hero item gets the
// whole section, as before.
const renderPageHero = renderers?.page_hero;
if (renderers && renderPageHero) {
  renderers.page_hero = async (props) => {
    if (props?.part !== "copy") return renderPageHero(props);
    const body = await renderPageHero({ ...props, part: undefined, editorItem: true });
    const copy = body.querySelector('[data-editable="array-item"][data-component="page_hero"]');
    const root = body.ownerDocument.createElement("div");
    if (copy) root.append(...copy.childNodes);
    return root;
  };
}

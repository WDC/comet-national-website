/**
 * Editable-region attributes for CloudCannon's Visual Editor — rendered on the
 * editor build only, so the production HTML on Vercel stays byte-identical.
 *
 * Write the skill's attributes as usual, with each value wrapped in `edit()`:
 *
 *   <h2 data-editable={edit("text")} data-prop={edit("heading")}>{heading}</h2>
 *   <ul data-editable={edit("array")} data-prop={edit(dataPath("footer", "companyLinks"))}>
 *     {links.map((l) => (
 *       <li data-editable={edit("array-item")}>
 *         <a href={l.href} data-editable={edit("text")} data-prop={edit("label")}>{l.label}</a>
 *       </li>
 *     ))}
 *   </ul>
 *
 * `edit(value)` is the value on the editor build and `undefined` on
 * production; Astro drops attributes whose value is `undefined`, so production
 * markup is unchanged. **Don't spread an attribute object** (`{...attrs}`)
 * onto an element of a component that has a scoped `<style>`: Astro then adds
 * an `astro-<hash>` class to that element in every build, production included.
 *
 * Hosts that exist only to carry a region use the components beside this
 * file: `EditableText.astro` (`<editable-text>`) and `EditableComponent.astro`
 * (`<editable-component>`); both render just their slot on production.
 *
 * Paths follow the skill's grammar: relative keys (`title`, `hero.title`),
 * `@data[<data_config key>].path`, `@file[/src/content/…/x.md].path`,
 * `@content`. Inside an array item, paths are relative to the item.
 */
import { editorBuild } from "@lib/editor-build";

/** `value` on the editor build, `undefined` (attribute omitted) on production. */
export function edit<T>(value: T): T | undefined {
  return editorBuild ? value : undefined;
}

/** `data-type` of a text region: `span` (plain, the default), `text` (inline rich text), `block` (multi-paragraph). */
export type TextType = "span" | "text" | "block";

/** Data-file path: `dataPath("navigation", "services.label")` → `@data[navigation].services.label`. */
export function dataPath(key: string, path?: string): string {
  return path ? `@data[${key}].${path}` : `@data[${key}]`;
}

/**
 * Another content file's field, for cross-collection items:
 * `filePath("services", "dry-van-ltl", "title")` → `@file[/src/content/services/dry-van-ltl.md].title`.
 */
export function filePath(collection: string, id: string, path?: string): string {
  const base = `@file[/src/content/${collection}/${id}.md]`;
  return path ? `${base}.${path}` : base;
}

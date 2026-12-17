/**
 * CloudCannon editor build flag.
 *
 * `PUBLIC_EDITOR_BUILD=true` is set only in CloudCannon's site settings (see
 * CLAUDE.md § CloudCannon); Vercel never sets it. It is a build-time constant,
 * so every `if (editorBuild …)` branch — region attributes, the Visual Editor
 * patches, the component registration import — folds away in the production
 * bundle and HTML. Never set it on Vercel.
 */
export const editorBuild: boolean = import.meta.env.PUBLIC_EDITOR_BUILD === "true";

/**
 * True when the page is open inside CloudCannon's Visual Editor. CloudCannon
 * sets `window.inEditorMode` before the page's first script runs. Always false
 * on the production build (constant-folded), and false on server render.
 */
export function inEditor(): boolean {
  return (
    editorBuild &&
    typeof window !== "undefined" &&
    (window as { inEditorMode?: boolean }).inEditorMode === true
  );
}

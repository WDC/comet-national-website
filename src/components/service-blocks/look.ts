/**
 * Per-page presentation of the service-body blocks. Not content: the twelve
 * service pages were designed one by one, and a few differ in heading measure
 * or list treatment. Each route file in src/pages/services/ passes its look to
 * <ServiceBlocks>; anything left out takes the default.
 */
export interface ServiceLook {
  /** Section-heading measure in `ch`. Default 24. */
  headingWidth?: 22 | 24 | 26 | 30;
  /** Bullet lists: "numbered" manifest (default) or a "plain" left-rule list. */
  bullets?: "numbered" | "plain";
  /** Titled grids: "sweep" highlight on hover (default) or "plain" underline-only tiles. */
  grid?: "sweep" | "plain";
}

/** Class for a section heading at the page's measure. */
export function headingClass(look: ServiceLook | undefined): string {
  const width = look?.headingWidth ?? 24;
  return width === 24 ? "svc-h2 display" : `svc-h2 svc-h2--w${width} display`;
}

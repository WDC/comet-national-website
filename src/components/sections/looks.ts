/**
 * Per-page presentation for the page-builder blocks, set in code by each
 * dedicated route (src/pages/<page>.astro → <PageView look="…">).
 *
 * The site's one-off pages were hand-built, each with its own hero proportions,
 * card styling and reveal rhythm. Those are design decisions, not content, so
 * they stay out of the CMS: a block renders the page's look when its route
 * passes one, and a neutral default (`undefined`) on pages editors create
 * (src/pages/[...slug].astro). Same pattern as the service pages'
 * src/components/service-blocks/look.ts.
 */
export type PageLook =
  | "home"
  | "why-comet"
  | "carriers"
  | "contact"
  | "get-a-quote"
  | "atlanta"
  | "services"
  | "industries"
  | "blog";

/** Subject line for the site-email links a page shows, if it sets one. */
export function mailSubject(look: PageLook | undefined): string | undefined {
  return look === "carriers" ? "Carrier setup" : undefined;
}

/** `mailto:` link to the site email, with the page's subject line when it has one. */
export function mailHref(email: string, look: PageLook | undefined): string {
  const subject = mailSubject(look);
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
}

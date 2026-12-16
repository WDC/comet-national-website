/**
 * Service taxonomy — the import surface for the ~30 places that list, link or
 * describe services (mega-menu, footer, OG cards, layouts, listings, JSON-LD).
 *
 * The data lives in src/content/services/<slug>.md (front matter only, edited in
 * CloudCannon); this module reads those files synchronously at build time and
 * keeps the exported names and shapes, so call sites at module scope need no
 * async refactor. The same files are the `services` content collection (Zod
 * schema in src/content.config.ts) that the per-slug route files read.
 * INDUSTRIES below follows the same pattern over src/content/industries/.
 *
 * Categories drive the mega-menu groupings (PLAN.md §2):
 *   - trailer:  By trailer type
 *   - facility: By facility / dock-side service
 *   - managed:  Brokerage / managed
 */

export type ServiceCategory = "trailer" | "facility" | "managed";

export interface ServiceItem {
  slug: string;
  title: string;
  category: ServiceCategory;
  blurb: string;
  /** Optional inherited equity line from the legacy brand. */
  equityLine?: string;
  /** Hero-art component name from src/components/animations/. */
  animation?: string;
  /** `serviceType` value for JSON-LD Service schema. */
  schemaServiceType: string;
  /**
   * Buyer-facing FAQs. Rendered as a visible section on the service page and
   * emitted as FAQPage JSON-LD. Kept defensible (no unaudited specifics) and in
   * the brand voice.
   */
  faqs?: Array<{ q: string; a: string }>;
}

/** Front matter of a src/content/services/*.md file, as parsed (nulls included). */
interface ServiceFrontmatter {
  title: string;
  order: number;
  category: ServiceCategory;
  blurb: string;
  equityLine?: string | null;
  schemaServiceType: string;
  animation?: string | null;
  faqs?: Array<{ q: string; a: string }> | null;
}

const serviceFiles = import.meta.glob<{ frontmatter: ServiceFrontmatter }>(
  "/src/content/services/*.md",
  { eager: true },
);

export const SERVICES: ServiceItem[] = Object.entries(serviceFiles)
  .map(([path, mod]) => ({ slug: path.slice(path.lastIndexOf("/") + 1, -".md".length), data: mod.frontmatter }))
  .sort((a, b) => a.data.order - b.data.order || a.slug.localeCompare(b.slug))
  .map(({ slug, data }) => ({
    slug,
    title: data.title,
    category: data.category,
    blurb: data.blurb,
    equityLine: data.equityLine ?? undefined,
    animation: data.animation ?? undefined,
    schemaServiceType: data.schemaServiceType,
    faqs: data.faqs ?? undefined,
  }));

export const SERVICES_BY_CATEGORY: Record<ServiceCategory, ServiceItem[]> = {
  trailer: SERVICES.filter((s) => s.category === "trailer"),
  facility: SERVICES.filter((s) => s.category === "facility"),
  managed: SERVICES.filter((s) => s.category === "managed"),
};

export const SERVICE_CATEGORY_LABEL: Record<ServiceCategory, string> = {
  trailer: "By trailer",
  facility: "By facility",
  managed: "Managed",
};

export function getService(slug: string): ServiceItem | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

/**
 * Reverse lookup: which industries recombine a given service. Powers the
 * "Common industries" cross-links on each service page (industry pages already
 * link out to services; this closes the loop the other way).
 */
export function getIndustriesForService(slug: string): IndustryItem[] {
  return INDUSTRIES.filter((i) => i.serviceSlugs.includes(slug));
}

export interface IndustryItem {
  slug: string;
  title: string;
  /** Short blurb for the home-page IndustriesBand. */
  blurb: string;
  /** Service slugs that recombine for this buyer. */
  serviceSlugs: string[];
  /** Optional inherited equity / positioning line. */
  equityLine?: string;
  /** One-paragraph hero lede used on the industry page. */
  heroLede?: string;
  /** Buyer descriptor — who reads this page. */
  buyer?: string;
  /** Cargo examples grid (mono tags). */
  cargoExamples?: string[];
  /** Pain → answer pairs for "What you call us for" grid. */
  challenges?: Array<{ challenge: string; answer: string }>;
  /** Animation slug — hero scene for the page hero-art slot. */
  animation?: string;
  /** Closing paragraph used as the "Why Comet for X" section. */
  whyComet?: string;
}

/** Front matter of a src/content/industries/*.md file, as parsed (nulls included). */
interface IndustryFrontmatter {
  title: string;
  order: number;
  blurb: string;
  serviceSlugs: string[];
  equityLine?: string | null;
  heroLede?: string | null;
  buyer?: string | null;
  cargoExamples?: string[] | null;
  challenges?: Array<{ challenge: string; answer: string }> | null;
  whySection?: { lede?: string | null } | null;
  animation?: string | null;
}

const industryFiles = import.meta.glob<{ frontmatter: IndustryFrontmatter }>(
  "/src/content/industries/*.md",
  { eager: true },
);

/**
 * Industries, read synchronously from src/content/industries/<slug>.md (the
 * `industries` content collection) and sorted by `order`. The page-only section
 * copy (eyebrows, headings, ledes) is read by the route through getEntry();
 * `whySection.lede` maps back to `whyComet`.
 */
export const INDUSTRIES: IndustryItem[] = Object.entries(industryFiles)
  .map(([path, mod]) => ({ slug: path.slice(path.lastIndexOf("/") + 1, -".md".length), data: mod.frontmatter }))
  .sort((a, b) => a.data.order - b.data.order || a.slug.localeCompare(b.slug))
  .map(({ slug, data }) => ({
    slug,
    title: data.title,
    blurb: data.blurb,
    serviceSlugs: data.serviceSlugs ?? [],
    equityLine: data.equityLine ?? undefined,
    heroLede: data.heroLede ?? undefined,
    buyer: data.buyer ?? undefined,
    cargoExamples: data.cargoExamples ?? undefined,
    challenges: data.challenges ?? undefined,
    animation: data.animation ?? undefined,
    whyComet: data.whySection?.lede ?? undefined,
  }));

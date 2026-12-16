/**
 * Per-page Open Graph card registry.
 *
 * Single source of truth for the branded 1200×630 share images generated at
 * /og/<key>.png by src/pages/og/[key].png.ts and referenced as each page's
 * og:image in BaseHead. Headlines mirror the page H1s; service/industry cards
 * are derived from the taxonomy so a new mode gets a card for free.
 *
 * Blog posts have their own generator (src/pages/blog/[slug]/og.png.ts); this
 * covers the marketing pages, which otherwise all shared one image.
 *
 * Page headlines are read from the pages collection (src/content/pages), so a
 * card follows its page's hero when an editor changes it; keys, paths and
 * kickers stay here. Pages editors create get a card too (PAGE_ENTRY_PAGES).
 */
import { SERVICES, INDUSTRIES, SERVICE_CATEGORY_LABEL } from "../services";
import { plainText } from "../typography";

export interface OgPage {
  /** Slug used in the image URL: /og/<key>.png */
  key: string;
  /** Canonical site path this card represents (no trailing slash; "/" for home). */
  path: string;
  /** Card headline — mirrors the page H1. */
  title: string;
  /** Top-right kicker, upper-cased by the renderer. */
  eyebrow: string;
}

/** Shared bottom-left brand line (upper-cased by the renderer). */
export const OG_META = "Atlanta · every mode since 1995";

interface PageFrontmatter {
  title?: string | null;
  content_blocks?: Array<{ _type?: string; title?: string | null; eyebrow?: string | null }> | null;
}

/** Front matter of every pages entry, keyed by its site path ("/" for index). */
const pageFiles = import.meta.glob<{ frontmatter: PageFrontmatter }>("/src/content/pages/**/*.md", {
  eager: true,
});
const PAGE_ENTRIES = Object.entries(pageFiles).map(([file, mod]) => {
  const id = file.slice("/src/content/pages/".length, -".md".length);
  return { id, path: id === "index" ? "/" : `/${id}`, data: mod.frontmatter ?? {} };
});
const ENTRY_BY_PATH = new Map(PAGE_ENTRIES.map((e) => [e.path, e]));

/** A page's hero block (home or inner), if it opens with one. */
function heroOf(data: PageFrontmatter) {
  return (data.content_blocks ?? []).find((b) => b._type === "page_hero" || b._type === "home_hero");
}

/**
 * Card headline for a page: its hero headline (markup and line breaks
 * flattened), else its title without the "| Comet National" suffix.
 */
function headlineFor(data: PageFrontmatter): string | undefined {
  const hero = plainText(heroOf(data)?.title);
  if (hero) return hero;
  const title = (data.title ?? "").split(" | ")[0]?.trim();
  return title || undefined;
}

/** The marketing pages with their own routes: key, path and kicker are fixed; the headline is read from the page. */
const STATIC_CARDS: Array<OgPage> = [
  { key: "home", path: "/", title: "We ship anything to anywhere.", eyebrow: "Atlanta · since 1995" },
  { key: "services", path: "/services", title: "Every mode. One team.", eyebrow: "Services" },
  { key: "industries", path: "/industries", title: "Built around how you buy freight.", eyebrow: "Industries" },
  { key: "why-comet", path: "/why-comet", title: "Not a marketplace. A team that answers.", eyebrow: "Why Comet" },
  { key: "contact", path: "/contact", title: "Pick up the phone or pick up the form.", eyebrow: "Contact" },
  { key: "get-a-quote", path: "/get-a-quote", title: "Get a quote.", eyebrow: "Quote" },
  { key: "carriers", path: "/carriers", title: "Run with a broker that picks up the phone.", eyebrow: "Carriers" },
  { key: "blog", path: "/blog", title: "Freight, plain-spoken.", eyebrow: "Blog" },
  { key: "locations-atlanta", path: "/locations/atlanta", title: "Our metro-Atlanta dock, just off I-85.", eyebrow: "Atlanta" },
  { key: "privacy", path: "/privacy", title: "Privacy Policy", eyebrow: "Legal" },
  { key: "terms", path: "/terms", title: "Terms of Use", eyebrow: "Legal" },
];

const STATIC_PAGES: OgPage[] = STATIC_CARDS.map((card) => {
  const entry = ENTRY_BY_PATH.get(card.path);
  return { ...card, title: (entry && headlineFor(entry.data)) || card.title };
});

/**
 * Pages editors created (served by src/pages/[...slug].astro): a card from the
 * page's hero headline and eyebrow, keyed `page-<path with / as ->`.
 */
const STATIC_PATHS = new Set(STATIC_CARDS.map((c) => c.path));
const PAGE_ENTRY_PAGES: OgPage[] = PAGE_ENTRIES.filter((e) => !STATIC_PATHS.has(e.path)).map((e) => ({
  key: `page-${e.id.replace(/\//g, "-")}`,
  path: e.path,
  title: headlineFor(e.data) ?? "Comet National",
  eyebrow: heroOf(e.data)?.eyebrow?.trim() || "Comet National",
}));

const SERVICE_PAGES: OgPage[] = SERVICES.map((s) => ({
  key: `services-${s.slug}`,
  path: `/services/${s.slug}`,
  title: `${s.title}.`,
  eyebrow: `Service · ${SERVICE_CATEGORY_LABEL[s.category]}`,
}));

const INDUSTRY_PAGES: OgPage[] = INDUSTRIES.map((i) => ({
  key: `industries-${i.slug}`,
  path: `/industries/${i.slug}`,
  title: `${i.title} freight.`,
  eyebrow: "Industry",
}));

export const OG_PAGES: OgPage[] = [...STATIC_PAGES, ...SERVICE_PAGES, ...INDUSTRY_PAGES, ...PAGE_ENTRY_PAGES];

const BY_PATH = new Map(OG_PAGES.map((p) => [p.path, p]));

/** Normalize a pathname to the registry's form ("/" for home, no trailing slash). */
function normalize(pathname: string): string {
  const p = pathname.replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** The OG page record for a pathname, if one exists. */
export function ogPageForPath(pathname: string): OgPage | undefined {
  return BY_PATH.get(normalize(pathname));
}

/** The site-relative og:image URL for a pathname, or undefined if none is generated. */
export function ogImageForPath(pathname: string): string | undefined {
  const page = ogPageForPath(pathname);
  return page ? `/og/${page.key}.png` : undefined;
}

/**
 * Primary-navigation taxonomy — the single source of truth for the enhanced
 * navbar. Each top-level section carries a "slab" of grouped sub-pages that
 * renders as a mega panel on wide viewports and as an expanding slab inside
 * the mobile drawer, so every viewport gets the same two-dimensional nav.
 *
 * Derived from the same data that powers the pages themselves
 * (src/lib/services.ts), so the nav can never drift from the site. Labels and
 * CTA copy live in `src/data/navigation.json` (editable in CloudCannon); ids,
 * section hrefs and the generated service/industry groups stay here.
 */

import {
  SERVICES_BY_CATEGORY,
  SERVICE_CATEGORY_LABEL,
  INDUSTRIES,
  type ServiceCategory,
} from "@lib/services";
import { SITE } from "@lib/site";
import navData from "@/data/navigation.json";

export interface NavSubItem {
  title: string;
  href: string;
  /** One-line supporting copy shown under the title in the slab. */
  blurb?: string;
}

export interface NavGroup {
  label: string;
  items: NavSubItem[];
}

export interface NavCta {
  eyebrow: string;
  line: string;
  label: string;
  href: string;
}

export interface NavSection {
  /** Stable id used for element ids / aria wiring. */
  id: string;
  label: string;
  /** Section landing page. The trigger navigates here; also used for the "view all" link. */
  href: string;
  /** Label for the explicit landing-page link inside the slab. */
  overviewLabel: string;
  groups: NavGroup[];
  cta: NavCta;
}

/** A plain top-level nav entry with no mega-menu slab — just a link. */
export interface NavLink {
  id: string;
  label: string;
  href: string;
}

export type NavItem = NavSection | NavLink;

export function isNavSection(item: NavItem): item is NavSection {
  return "groups" in item;
}

const serviceCategories: ServiceCategory[] = ["trailer", "facility", "managed"];

const { services, industries, company, blog } = navData;

export const NAV_ITEMS: NavItem[] = [
  {
    id: "services",
    label: services.label,
    href: "/services",
    overviewLabel: services.overviewLabel,
    groups: serviceCategories.map((c) => ({
      label: SERVICE_CATEGORY_LABEL[c],
      items: SERVICES_BY_CATEGORY[c].map((s) => ({
        title: s.title,
        href: `/services/${s.slug}`,
        blurb: s.blurb,
      })),
    })),
    cta: { ...services.cta },
  },
  {
    id: "industries",
    label: industries.label,
    href: "/industries",
    overviewLabel: industries.overviewLabel,
    groups: [
      {
        label: industries.groupLabel,
        items: INDUSTRIES.map((i) => ({
          title: i.title,
          href: `/industries/${i.slug}`,
          blurb: i.blurb,
        })),
      },
    ],
    cta: {
      ...industries.cta,
      // The tagline leads the line, so it tracks site.json.
      line: `${SITE.tagline} ${industries.cta.line}`,
    },
  },
  {
    id: "company",
    label: company.label,
    href: company.href,
    overviewLabel: company.overviewLabel,
    groups: [
      {
        label: company.groupLabel,
        items: company.links.map((l) => ({ title: l.title, href: l.href, blurb: l.blurb })),
      },
    ],
    cta: {
      eyebrow: company.cta.eyebrow,
      line: company.cta.line,
      // The button is the phone number — one source of truth in site.json.
      label: SITE.phone,
      href: `tel:${SITE.phoneE164}`,
    },
  },
  {
    id: "blog",
    label: blog.label,
    href: "/blog",
  },
];

/** Section is "active" when the current path sits on its landing page or any sub-page. */
export function isSectionActive(section: NavSection, pathname: string): boolean {
  const matches = (href: string) =>
    !href.startsWith("tel:") && (pathname === href || pathname.startsWith(`${href}/`));
  if (matches(section.href)) return true;
  return section.groups.some((g) => g.items.some((i) => matches(i.href)));
}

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
import { dataPath, filePath } from "@/cloudcannon/editable";

export interface NavSubItem {
  title: string;
  href: string;
  /** One-line supporting copy shown under the title in the slab. */
  blurb?: string;
  /**
   * Visual Editor: the file this item's `title`/`blurb` come from
   * (`@file[…]` for collection entries). Omitted for items inside an array
   * region, whose paths are relative to the item.
   */
  source?: string;
}

export interface NavGroup {
  label: string;
  items: NavSubItem[];
  /** Visual Editor: `data-prop` of the group label, when it is editable copy. */
  labelSource?: string;
  /** Visual Editor: `data-prop` of the items array, when the items come from a data-file array. */
  itemsSource?: string;
}

export interface NavCta {
  eyebrow: string;
  /** Text shown before `line` (the site tagline on the Industries menu). */
  lead?: string;
  line: string;
  label: string;
  href: string;
  /** Visual Editor: `false` when `label` isn't the menu's own copy (the phone number). */
  labelEditable?: boolean;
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
  /** Visual Editor: `data-prop` of this section's object in navigation.json. */
  source: string;
}

/** A plain top-level nav entry with no mega-menu slab — just a link. */
export interface NavLink {
  id: string;
  label: string;
  href: string;
  /** Visual Editor: `data-prop` of this link's object in navigation.json. */
  source: string;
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
        source: filePath("services", s.slug),
      })),
    })),
    cta: { ...services.cta },
    source: dataPath("navigation", "services"),
  },
  {
    id: "industries",
    label: industries.label,
    href: "/industries",
    overviewLabel: industries.overviewLabel,
    groups: [
      {
        label: industries.groupLabel,
        labelSource: dataPath("navigation", "industries.groupLabel"),
        items: INDUSTRIES.map((i) => ({
          title: i.title,
          href: `/industries/${i.slug}`,
          blurb: i.blurb,
          source: filePath("industries", i.slug),
        })),
      },
    ],
    cta: {
      ...industries.cta,
      // The tagline leads the line, so it tracks site.json.
      lead: SITE.tagline,
    },
    source: dataPath("navigation", "industries"),
  },
  {
    id: "company",
    label: company.label,
    href: company.href,
    overviewLabel: company.overviewLabel,
    groups: [
      {
        label: company.groupLabel,
        labelSource: dataPath("navigation", "company.groupLabel"),
        items: company.links.map((l) => ({ title: l.title, href: l.href, blurb: l.blurb })),
        itemsSource: dataPath("navigation", "company.links"),
      },
    ],
    cta: {
      eyebrow: company.cta.eyebrow,
      line: company.cta.line,
      // The button is the phone number — one source of truth in site.json.
      label: SITE.phone,
      href: `tel:${SITE.phoneE164}`,
      labelEditable: false,
    },
    source: dataPath("navigation", "company"),
  },
  {
    id: "blog",
    label: blog.label,
    href: "/blog",
    source: dataPath("navigation", "blog"),
  },
];

/** Section is "active" when the current path sits on its landing page or any sub-page. */
export function isSectionActive(section: NavSection, pathname: string): boolean {
  const matches = (href: string) =>
    !href.startsWith("tel:") && (pathname === href || pathname.startsWith(`${href}/`));
  if (matches(section.href)) return true;
  return section.groups.some((g) => g.items.some((i) => matches(i.href)));
}

/**
 * Visual Editor `data-prop` for a sub-item's `title` / `blurb`: relative inside
 * a data-file array region, the entry's own file for collection items.
 */
export function navItemProp(
  group: NavGroup,
  item: NavSubItem,
  key: "title" | "blurb",
): string | undefined {
  if (group.itemsSource) return key;
  return item.source ? `${item.source}.${key}` : undefined;
}

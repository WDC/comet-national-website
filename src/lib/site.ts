/**
 * Site-wide config singleton.
 * Authoritative NAP, brand strings, and shared values.
 *
 * Everything but `url` lives in `src/data/site.json` so editors can change it
 * in CloudCannon; this module stays the one import surface (`SITE`). `url` is
 * the canonical host and stays in code — `astro.config.mjs`, `scripts/*` and
 * `vercel.json` mirror it.
 *
 * Relative JSON import (not `@/`): `scripts/*` import this module under tsx.
 */
import siteData from "../data/site.json";

type CountryCode = "US" | "CA";
type Weekday = "Mo" | "Tu" | "We" | "Th" | "Fr" | "Sa" | "Su";

export interface SiteConfig {
  readonly url: string;
  readonly name: string;
  readonly legalName: string;
  readonly tagline: string;
  readonly subline: string;
  readonly trustLine: string;
  readonly foundingYear: number;
  readonly phone: string;
  readonly phoneE164: string;
  readonly email: string;
  readonly address: {
    readonly street: string;
    readonly locality: string;
    readonly region: string;
    readonly postal: string;
    readonly country: string;
  };
  readonly areaServed: readonly CountryCode[];
  readonly hours: { readonly open: string; readonly close: string; readonly days: readonly Weekday[] };
  readonly socials: readonly { readonly platform: string; readonly url: string }[];
  readonly defaultOgImage: string;
}

// The JSON widens literals (country codes, weekdays) to string; the CloudCannon
// inputs constrain those to select values, so the cast restores the narrow type.
export const SITE: SiteConfig = {
  url: "https://www.cometnational.com",
  ...(siteData as Omit<SiteConfig, "url">),
};

/**
 * Fill `{phone}` and `{email}` in an editor-written string (page search
 * descriptions) with the Site settings values, so a page never holds its own
 * copy of the number. Unknown `{tokens}` are left as written.
 */
export function fillSiteTokens(text: string): string {
  return text.replace(/\{(phone|email)\}/g, (_, key: "phone" | "email") => SITE[key]);
}

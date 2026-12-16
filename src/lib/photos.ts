/**
 * Photography registry — one source of truth for every photograph the site
 * renders, keyed by where it is used.
 *
 * Every image here is licensed stock from Unsplash (https://unsplash.com/license:
 * free for commercial use, no attribution required — credits kept anyway so the
 * provenance is auditable). They are placeholders for real fleet, dock, and load
 * photography: swap a file in `src/assets/photos/` and update `src`/`alt`/`credit`
 * in `src/data/photos.json` (editable in CloudCannon), and every page picks it
 * up. This module resolves each entry's `src` path to the optimized asset.
 *
 * Rendering goes through `<HeroPhoto>` (background layer behind hero copy) and
 * `<PhotoBand>` (full-bleed editorial band), both of which use `astro:assets`
 * so the Vercel image service serves responsive AVIF/WebP.
 */
import type { ImageMetadata } from "astro";
import photoData from "@/data/photos.json";

export interface Photo {
  src: ImageMetadata;
  /** Descriptive alt for when the photo is content (PhotoBand). Backgrounds use "". */
  alt: string;
  /** Photographer · source, for the provenance record. */
  credit: string;
  /** Where the subject sits, so `object-position` keeps it out from under the copy. */
  focus?: "center" | "right" | "left" | "bottom";
}

/** One row of src/data/photos.json. `src` is the repo-relative asset path. */
interface PhotoEntry {
  id: string;
  name: string | null;
  src: string;
  alt: string | null;
  credit: string | null;
  focus: string | null;
}

// Every optimized photo, keyed by repo-relative path ("/src/assets/photos/x.jpg"),
// so the data file can name an image by path and still go through astro:assets.
const ASSETS = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/photos/*.{jpg,jpeg,png,webp,avif}",
  { eager: true },
);

const FOCUS = new Set(["center", "right", "left", "bottom"]);

export const PHOTOS: Record<string, Photo> = Object.fromEntries(
  (photoData as PhotoEntry[]).map((entry) => {
    const asset = ASSETS[entry.src];
    if (!asset) {
      throw new Error(`photos.json: "${entry.id}" points at ${entry.src}, which is not in src/assets/photos/`);
    }
    const focus = entry.focus && FOCUS.has(entry.focus) ? (entry.focus as Photo["focus"]) : "center";
    return [entry.id, { src: asset.default, alt: entry.alt ?? "", credit: entry.credit ?? "", focus }];
  }),
);

export type PhotoKey = string;

/** Look up a photo by key; an unknown key fails the build rather than rendering a hole. */
export function getPhoto(key: PhotoKey): Photo {
  const photo = PHOTOS[key];
  if (!photo) throw new Error(`Unknown photo key "${key}" — add it to src/data/photos.json`);
  return photo;
}

/** Service slugs share their photo key; anything unmapped falls back to the hub image. */
export function photoForService(slug: string): PhotoKey {
  return slug in PHOTOS ? slug : "services-hub";
}

/** Industry slugs share their photo key; anything unmapped falls back to the hub image. */
export function photoForIndustry(slug: string): PhotoKey {
  return slug in PHOTOS ? slug : "industries-hub";
}

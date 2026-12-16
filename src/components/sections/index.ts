/**
 * Page-builder blocks, keyed by the `_type` discriminator used in
 * src/content/pages/*.md `content_blocks` (structures co-located here as
 * <_type>.cloudcannon.structure-value.yml). One component per `_type`.
 */
import Hero from "./Hero.astro";
import PhotoBand from "./PhotoBand.astro";
import TrustStrip from "./TrustStrip.astro";
import ModeSelector from "./ModeSelector.astro";
import CometDifference from "./CometDifference.astro";
import IndustriesBand from "./IndustriesBand.astro";
import HowItWorks from "./HowItWorks.astro";
import CoverageMap from "./CoverageMap.astro";
import StatBand from "./StatBand.astro";
import QuoteCTA from "./QuoteCTA.astro";
import Testimonials from "./Testimonials.astro";
import PageHero from "./PageHero.astro";
import OriginStory from "./OriginStory.astro";
import MissionVision from "./MissionVision.astro";
import NumberedCards from "./NumberedCards.astro";
import ChecklistPanel from "./ChecklistPanel.astro";
import ContactDetails from "./ContactDetails.astro";
import QuoteFormBlock from "./QuoteFormBlock.astro";
import LocationDetails from "./LocationDetails.astro";
import ServiceListing from "./ServiceListing.astro";
import IndustryListing from "./IndustryListing.astro";
import PostList from "./PostList.astro";
import RichText from "./RichText.astro";
import type { PageBlock } from "../../content.config";

export const pageBlockComponents = {
  home_hero: Hero,
  photo_band: PhotoBand,
  trust_strip: TrustStrip,
  mode_selector: ModeSelector,
  comet_difference: CometDifference,
  industries_band: IndustriesBand,
  how_it_works: HowItWorks,
  coverage_map: CoverageMap,
  stat_band: StatBand,
  quote_cta: QuoteCTA,
  testimonials: Testimonials,
  page_hero: PageHero,
  origin_story: OriginStory,
  mission_vision: MissionVision,
  numbered_cards: NumberedCards,
  checklist_panel: ChecklistPanel,
  contact_details: ContactDetails,
  quote_form: QuoteFormBlock,
  location_details: LocationDetails,
  service_listing: ServiceListing,
  industry_listing: IndustryListing,
  post_list: PostList,
  rich_text: RichText,
} as const satisfies Record<PageBlock["_type"], unknown>;

export type PageBlockType = keyof typeof pageBlockComponents;

/**
 * Card blocks that sit inside the page hero when they directly follow it —
 * the contact, location and quote pages and the carriers page were built with
 * their cards in the hero's container, on its photo. Anywhere else they
 * render as a section of their own.
 */
export function isInset(block: PageBlock): boolean {
  switch (block._type) {
    case "checklist_panel":
    case "contact_details":
    case "quote_form":
    case "location_details":
      return true;
    case "numbered_cards":
      return block.variant === "list";
    default:
      return false;
  }
}

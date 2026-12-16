/**
 * Service taxonomy — the import surface for the ~30 places that list, link or
 * describe services (mega-menu, footer, OG cards, layouts, listings, JSON-LD).
 *
 * The data lives in src/content/services/<slug>.md (front matter only, edited in
 * CloudCannon); this module reads those files synchronously at build time and
 * keeps the exported names and shapes, so call sites at module scope need no
 * async refactor. The same files are the `services` content collection (Zod
 * schema in src/content.config.ts) that the per-slug route files read.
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

export const INDUSTRIES: IndustryItem[] = [
  {
    slug: "construction",
    title: "Construction",
    blurb: "Flatbed LTL, full flatbed, and jobsite delivery for builders.",
    serviceSlugs: ["flatbed-ltl", "flatbed-open-deck", "hotshot", "warehousing-fulfillment"],
    equityLine: "Built around the way GCs and superintendents actually order freight.",
    heroLede:
      "Steel by the bundle. Pre-cast on a Tuesday. A generator that has to be on-site before the inspection at 7 a.m. Construction freight breaks every assumption commodity LTL carriers make — so we built our flatbed and jobsite service around the way the schedule actually moves.",
    buyer: "General contractors · superintendents · jobsite logistics managers",
    cargoExamples: [
      "Structural steel",
      "Rebar bundles",
      "Pre-cast concrete",
      "Pipe & conduit",
      "Generators",
      "HVAC rooftop units",
      "Scaffolding",
      "Lumber & treated wood",
      "Roofing materials",
      "Site trailers",
      "Heavy tools",
      "Materials for inspection windows",
    ],
    challenges: [
      { challenge: "Jobsite access is tight", answer: "Flatbed with hand-unload, hotshot for back-lot drops, pup-trailer splits where a 53′ won’t fit." },
      { challenge: "Inspection or pour deadlines", answer: "Hotshot dispatch typically within 2 hours · direct origin-to-destination · no consolidation stops." },
      { challenge: "Material delivered too early", answer: "Lilburn warehouse staging · release to site on your draw schedule." },
      { challenge: "Oversize or over-height load", answer: "Step-deck, double-drop, RGN · permits and pilot routes handled in-house." },
      { challenge: "Partial flatbed cost trap", answer: "Flatbed LTL billed by linear feet · no phantom density or accessorial surprises." },
      { challenge: "POD friction with the office", answer: "Same-day digital POD · driver phone shared on every dispatch." },
    ],
    animation: "ConstructionRise",
    whyComet:
      "Construction logistics is a sequencing problem dressed up as a shipping problem. We’ve been the carrier behind the schedules of GCs across the southeast since 1995 — we know the difference between a permit you can route around and one you can’t, between a foreman who’ll hand-unload and one who won’t.",
  },
  {
    slug: "manufacturing-industrial",
    title: "Manufacturing & Industrial",
    blurb: "Volume LTL, FTL, warehousing, and cross-docking for plant logistics.",
    serviceSlugs: ["volume-ltl", "full-truckload", "warehousing-fulfillment", "cross-docking"],
    equityLine: "Plant logistics that respect the production schedule.",
    heroLede:
      "When the line stops, the freight stops paying for itself. We move the inbound parts, the outbound finished goods, and the in-process WIP that keeps the plant running — with the dock-side scheduling and clean paperwork that production planners actually need.",
    buyer: "Plant managers · production planners · supply chain leads",
    cargoExamples: [
      "Raw materials",
      "Stamped components",
      "Castings & forgings",
      "Sub-assemblies",
      "Production tooling",
      "MRO supplies",
      "Packaging stock",
      "Finished goods",
      "Pallets of WIP",
      "Drums & totes",
      "Returnable dunnage",
      "Spare-part kits",
    ],
    challenges: [
      { challenge: "Line-down emergency", answer: "Hotshot dispatch · 24/7 phone · driver often rolling within the hour." },
      { challenge: "JIT inbound windows", answer: "Scheduled-arrival LTL · dock-time confirmed before the truck rolls." },
      { challenge: "Multiple suppliers, one inbound trailer", answer: "Inbound consolidation at our Lilburn cross-dock." },
      { challenge: "Outbound to regional DCs", answer: "Pool distribution · one inbound load, fanned-out outbound LTL." },
      { challenge: "Inventory overflow at the plant", answer: "Short- and long-term pallet storage two miles off I-85." },
      { challenge: "Inbound QA hold", answer: "Inspection-hold staging · counted, photographed, released on your approval." },
    ],
    animation: "PlantFlow",
    whyComet:
      "Plant logistics rewards the carrier who picks up the phone and knows the part number. We’re an asset-based carrier with a brokerage arm and a warehouse — so the answer to ‘can you also do X’ is almost always yes, from the same dispatcher, on the same BOL.",
  },
  {
    slug: "building-materials",
    title: "Building Materials",
    blurb: "Flatbed, LTL consolidation, and storage for distributors.",
    serviceSlugs: ["flatbed-ltl", "dry-van-ltl", "volume-ltl", "warehousing-fulfillment"],
    equityLine: "Distribution freight that respects the dealer’s calendar.",
    heroLede:
      "A pallet of fasteners doesn’t move the same way a pre-hung door does. We carry building-materials freight the way distributors actually buy it — partial flatbed for the long stuff, dry van for the boxed, and warehouse staging for the seasonal swings.",
    buyer: "Building-materials distributors · branch managers · purchasing leads",
    cargoExamples: [
      "Pre-hung doors",
      "Windows & glazing",
      "Drywall & wallboard",
      "Insulation",
      "Plumbing fixtures",
      "Electrical supply",
      "Fasteners & hardware",
      "Adhesives & sealants",
      "Tile & stone",
      "Cabinetry",
      "Trim & moulding",
      "Roofing & siding",
    ],
    challenges: [
      { challenge: "Long product, partial load", answer: "Flatbed LTL · billed by linear feet · no phantom density charges." },
      { challenge: "Branch replenishment cycles", answer: "Scheduled weekly lanes · single-touchpoint dispatch out of Atlanta." },
      { challenge: "Pre-season buy, off-season storage", answer: "Short- and long-term warehousing · release on your sell-through." },
      { challenge: "Yard-to-yard rebalancing", answer: "Volume LTL or pool distribution between branches." },
      { challenge: "Damage claims on glazing & doors", answer: "Cargo-specific securement · photograph in / photograph out." },
      { challenge: "Special-order rush", answer: "Hotshot dispatch when a contractor walk-in becomes a same-day need." },
    ],
    animation: "MaterialsStack",
    whyComet:
      "Building-materials distribution is a relationship business — and so is freight. The same dispatcher learns your branches, your seasonal swings, and the products that always need extra care. That continuity is the difference between freight as overhead and freight as a competitive edge.",
  },
  {
    slug: "machinery-equipment",
    title: "Machinery & Equipment",
    blurb: "Open deck, oversized, and distressed load recovery.",
    serviceSlugs: ["flatbed-open-deck", "distressed-load-recovery", "hotshot", "transloading"],
    equityLine: "Heavy iron, handled by people who’ve been around heavy iron.",
    heroLede:
      "A piece of machinery in the wrong hands becomes a freight claim. We’ve moved presses, gensets, transformers, and yellow iron since long before the routing software existed — with the equipment, the securement, and the permitting know-how that protects the asset and the timeline.",
    buyer: "Equipment dealers · OEM logistics teams · industrial buyers",
    cargoExamples: [
      "Industrial pumps",
      "Generators",
      "Transformers",
      "Construction equipment",
      "Machine tools",
      "Compressors",
      "HVAC chillers",
      "Hydraulic presses",
      "Yellow iron",
      "Skid-mount packages",
      "Process tanks",
      "Conveyor lines",
    ],
    challenges: [
      { challenge: "Over-dimensional load", answer: "Step-deck, double-drop, RGN · permits and pilots routed in-house." },
      { challenge: "Load damaged in transit", answer: "Same-day distressed-load recovery · restack, rewrap, document." },
      { challenge: "Driver-load vs. roll-on", answer: "RGN drive-on, crane-loaded flatbed, or forklift drop — your dock or ours." },
      { challenge: "Port to inland delivery", answer: "Transload at our Lilburn dock · container to flatbed in the same shift." },
      { challenge: "Time-critical down-machine part", answer: "Hotshot dispatch · driver typically moving within 2 hours of confirmation." },
      { challenge: "Multi-piece project freight", answer: "Sequenced delivery with staging at our warehouse between drops." },
    ],
    animation: "HeavyHaul",
    whyComet:
      "Machinery freight has consequences. A misrouted permit costs days; a mis-set chain costs the asset. We’ve spent three decades earning the calls that other brokers pass on — because the carrier who’s done it before is the one who actually finishes the job.",
  },
];

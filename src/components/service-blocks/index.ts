/**
 * Service-body blocks, keyed by the `_type` discriminator used in
 * src/content/services/*.md `content_blocks` (structures co-located here as
 * <_type>.cloudcannon.structure-value.yml).
 */
import ServiceText from "./ServiceText.astro";
import CargoGrid from "./CargoGrid.astro";
import FeatureGrid from "./FeatureGrid.astro";
import CostCompare from "./CostCompare.astro";

export const serviceBlockComponents = {
  service_text: ServiceText,
  cargo_grid: CargoGrid,
  feature_grid: FeatureGrid,
  cost_compare: CostCompare,
} as const;

export type ServiceBlockType = keyof typeof serviceBlockComponents;

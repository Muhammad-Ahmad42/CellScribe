import { CELL_PAGE_VARIANTS } from "./cell-page-variants";
import { FORECAST_VARIANTS } from "./forecast-variants";
import { NETWORK_HEALTH_VARIANTS } from "./network-health-variants";
import { SITES_VARIANTS } from "./sites-variants";

export const NETWORK_VARIANTS: readonly string[] = [
  ...CELL_PAGE_VARIANTS,
  ...FORECAST_VARIANTS,
  ...NETWORK_HEALTH_VARIANTS,
  ...SITES_VARIANTS,
];
// The network feature's fixture variants the scenario switcher lists: one spread per screen (D5, D8, J9).

import { OVERVIEW_VARIANTS } from "./manager-overview-variants";
import { OPERATIONS_VARIANTS } from "./operations-variants";
import { WORKLOAD_VARIANTS } from "./team-workload-variants";

export const MANAGER_VARIANTS: readonly string[] = [
  ...OVERVIEW_VARIANTS,
  ...OPERATIONS_VARIANTS,
  ...WORKLOAD_VARIANTS,
];
// The manager feature's fixture variants the scenario switcher lists: one spread per screen (H1).

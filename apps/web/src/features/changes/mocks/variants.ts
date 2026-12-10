import { CHANGE_PROPOSAL_VARIANTS } from "./change-proposal-variants";
import { CHANGES_VARIANTS as LIST_VARIANTS } from "./changes-variants";
import { ENERGY_VARIANTS } from "./energy-variants";
import { VERIFICATION_VARIANTS } from "./verification-variants";

export const CHANGES_VARIANTS: readonly string[] = [
  ...LIST_VARIANTS,
  ...VERIFICATION_VARIANTS,
  ...ENERGY_VARIANTS,
  ...CHANGE_PROPOSAL_VARIANTS,
];
// The changes feature's fixture variants the scenario switcher lists: one spread per screen (D9, D10).

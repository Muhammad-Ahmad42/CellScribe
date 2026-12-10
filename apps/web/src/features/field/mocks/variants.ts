import { DEVICES_VARIANTS } from "./devices-variants";
import { SESSION_VARIANTS } from "./session-variants";
import { VISITS_VARIANTS } from "./visits-variants";

export const FIELD_VARIANTS: readonly string[] = [
  ...DEVICES_VARIANTS,
  ...VISITS_VARIANTS,
  ...SESSION_VARIANTS,
];
// The field feature's fixture variants the scenario switcher lists: one spread per screen (J16; K13 and K14 add theirs).

import { parseAsInteger, parseAsString } from "nuqs";

export const COMPLIANCE_QUERY = {
  pack: parseAsString.withOptions({ history: "replace" }),
  kpi: parseAsInteger.withOptions({ history: "replace" }),
};
// G3's choices in the address (G3 §6): ?pack= names the pack shown, ?kpi= the KPI slot of the cells table; defaults stay out of it.

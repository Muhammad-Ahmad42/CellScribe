import type { VisitState } from "./visits-schema";

export interface VisitsFilters {
  day?: string;
  person?: string;
  state?: VisitState;
  limit: number;
  cursor?: string;
}
// The filters of one read of K13's visits (K13 §6): a day, an engineer or "unassigned", a state, and the page.

import type { ReportKind } from "./report-schema";

export type ReportStateFilter = "ready" | "generating" | "failed";

export interface ReportFilters {
  kind?: readonly ReportKind[];
  state?: ReportStateFilter;
  day?: string;
  cursor?: string;
  limit?: number;
}
// The filters of G1's list (G1 §6): kind, state and day, with the cursor and the page size.

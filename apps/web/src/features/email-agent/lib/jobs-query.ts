import { parseAsStringLiteral } from "nuqs";

import type { JobFilters, JobStateFilter } from "../services/jobs-service";

export const JOB_STATE_VALUES = ["running", "waiting", "failed"] as const;

export const JOBS_QUERY = { state: parseAsStringLiteral(JOB_STATE_VALUES) };

export const JOBS_PAGE_SIZE = 50;

export function jobFilters(state: JobStateFilter | null): JobFilters {
  return { state: state ?? undefined, limit: JOBS_PAGE_SIZE };
}
// F4's one filter in the address (F4 §6): ?state=running, waiting or failed, anything else reading as All, and the service's filters.

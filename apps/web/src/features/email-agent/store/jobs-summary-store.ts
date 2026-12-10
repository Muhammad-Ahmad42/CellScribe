import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { JobsSummary } from "../schemas/job-schema";
import { jobsService } from "../services";

export type JobsSummaryStore = ResourceStore<JobsSummary>;

export const jobsSummaryKey = (workspaceId: string) =>
  `email-agent.jobs.summary:${workspaceId}`;

export function createJobsSummaryStore(workspaceId: string): JobsSummaryStore {
  return createResourceStore<JobsSummary>(
    async () => ({ data: await jobsService.getSummary(workspaceId) }),
    { isEmpty: () => false, invalidatedBy: jobsService.subscribe },
  );
}
// The jobs summary store (F4 §6): the counts, the oldest wait and the files in progress, which fail apart from the list.

import { now } from "@/lib/clock";
import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  mockJobs,
  mockJobsSummary,
  retryKeys,
  retryMockJob,
  subscribeMockJobs,
} from "../mocks/jobs-mock-state";
import { REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import type { JobFilters, JobsService } from "./jobs-service";

export { resetMockJobs } from "../mocks/jobs-mock-state";

const PAGE_SIZE = 50;
function list(workspaceId: string, { state, cursor, limit }: JobFilters) {
  const rows = mockJobs(workspaceId).filter(
    (job) => !state || job.state === state,
  );
  const from = Number(cursor ?? 0) || 0;
  const to = from + (limit ?? PAGE_SIZE);
  const next_cursor = to < rows.length ? String(to) : null;
  return { data: rows.slice(from, to), next_cursor };
}

export const jobsService: JobsService = {
  listJobs: (workspaceId, filters) =>
    runMock(SOURCE, () => list(workspaceId, filters), {
      empty: { data: [], next_cursor: null },
    }),
  getSummary: (workspaceId) =>
    runMock(SOURCE, () => mockJobsSummary(workspaceId), {
      empty: {
        running: 0,
        waiting: 0,
        failed: 0,
        oldest_waiting_at: null,
        files_in_progress: [],
        checked_at: new Date(now()).toISOString(),
      },
    }),
  retryJob: (workspaceId, jobId, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      retryKeys.run(idempotencyKey, { jobId }, () => {
        const queued = retryMockJob(workspaceId, jobId);
        return { queued, job: { id: jobId } };
      }),
    ),
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener, SOURCE);
    const jobs = subscribeMockJobs(listener);
    return () => {
      controls();
      jobs();
    };
  },
};
// The mock jobs service: North's queue with the state filter and 50 a page, its summary, and a retry that moves a failed job on.

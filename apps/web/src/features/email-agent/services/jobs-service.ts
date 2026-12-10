import type { WriteOptions } from "@/lib/store";

import type {
  JobRetryAccepted,
  JobsSummary,
  QueueJobPage,
} from "../schemas/job-schema";

export type JobStateFilter = "running" | "waiting" | "failed";

export interface JobFilters {
  state?: JobStateFilter;
  cursor?: string;
  limit?: number;
}

export interface JobReadOptions {
  signal?: AbortSignal;
}

export type JobKeyOptions = Pick<WriteOptions, "idempotencyKey">;

export interface JobsService {
  listJobs(
    workspaceId: string,
    filters: JobFilters,
    options?: JobReadOptions,
  ): Promise<QueueJobPage>;
  getSummary(
    workspaceId: string,
    options?: JobReadOptions,
  ): Promise<JobsSummary>;
  retryJob(
    workspaceId: string,
    jobId: string,
    options: JobKeyOptions,
  ): Promise<JobRetryAccepted>;
  subscribe?(listener: () => void): () => void;
}
// The jobs service (F4 §6): the queue's page with its state filter, its summary, and the retry of a failed job with its key.

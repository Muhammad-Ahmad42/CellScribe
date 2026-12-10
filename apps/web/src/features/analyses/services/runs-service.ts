import type { WriteOptions } from "@/lib/store";

import type {
  RunCommandAccepted,
  RunRequest,
  RunsStarted,
} from "../schemas/run-command-schema";
import type { RunPage } from "../schemas/run-list-schema";
import type { RunTrigger } from "../schemas/run-parts-schema";
import type { Run } from "../schemas/run-schema";
import type { ReadOptions } from "./loads-service";

export type RunStateFilter = "running" | "done" | "failed";

export interface RunFilters {
  state?: RunStateFilter;
  trigger?: readonly RunTrigger[];
  day?: string;
  cursor?: string;
  limit?: number;
}

export type RunKeyOptions = Pick<WriteOptions, "idempotencyKey">;

export interface RunsService {
  listRuns(
    workspaceId: string,
    filters: RunFilters,
    options?: ReadOptions,
  ): Promise<RunPage>;
  getRun(
    workspaceId: string,
    runId: string,
    options?: ReadOptions,
  ): Promise<Run>;
  startRuns(
    workspaceId: string,
    request: RunRequest,
    options: RunKeyOptions,
  ): Promise<RunsStarted>;
  cancelRun(
    workspaceId: string,
    runId: string,
    options: RunKeyOptions,
  ): Promise<RunCommandAccepted>;
  retryRun(
    workspaceId: string,
    runId: string,
    options: RunKeyOptions,
  ): Promise<RunCommandAccepted>;
  subscribe?(listener: () => void): () => void;
}
// The runs service (E1, E2, E4 to E6): list with E1's filters, one run, start one run per day, cancel, retry, and the change signal.

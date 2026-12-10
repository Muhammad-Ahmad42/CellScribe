import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  runCommandAcceptedSchema,
  runsStartedSchema,
} from "../schemas/run-command-schema";
import { runPageSchema } from "../schemas/run-list-schema";
import { runSchema } from "../schemas/run-schema";
import type { RunFilters, RunKeyOptions, RunsService } from "./runs-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/runs`;

const runPath = (workspaceId: string, runId: string) =>
  `${base(workspaceId)}/${pathSegment(runId)}`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

function query(filters: RunFilters) {
  const { state, trigger, day, cursor, limit } = filters;
  return {
    state,
    trigger: trigger?.length ? trigger.join(",") : undefined,
    day,
    cursor,
    limit,
  };
}

const headers = (options: RunKeyOptions) =>
  writeHeaders({ ...options, ifMatch: null });

async function command(path: string, options: RunKeyOptions) {
  const response = await http.post<unknown>(path, null, {
    headers: headers(options),
  });
  return parsed(runCommandAcceptedSchema, response.data, "run command");
}

export const runsService: RunsService = {
  async listRuns(workspaceId, filters, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: query(filters),
      signal: options?.signal,
    });
    return parsed(runPageSchema, response.data, "runs list");
  },
  async getRun(workspaceId, runId, options) {
    const response = await http.get<unknown>(runPath(workspaceId, runId), {
      signal: options?.signal,
    });
    return parsed(runSchema, response.data, "run");
  },
  async startRuns(workspaceId, request, options) {
    const response = await http.post<unknown>(base(workspaceId), request, {
      headers: headers(options),
    });
    return parsed(runsStartedSchema, response.data, "run start");
  },
  cancelRun: (workspaceId, runId, options) =>
    command(`${runPath(workspaceId, runId)}/cancel`, options),
  retryRun: (workspaceId, runId, options) =>
    command(`${runPath(workspaceId, runId)}/retry`, options),
};
// The live runs service: listRuns, getRun, startRuns, cancelRun and retryRun through lib/http, each answer parsed with Zod.

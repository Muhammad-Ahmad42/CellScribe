import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  jobRetryAcceptedSchema,
  jobsSummarySchema,
  queueJobPageSchema,
} from "../schemas/job-schema";
import type { JobsService } from "./jobs-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/jobs`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const jobsService: JobsService = {
  async listJobs(workspaceId, filters, options) {
    const { state, cursor, limit } = filters;
    const response = await http.get<unknown>(base(workspaceId), {
      params: { state, cursor, limit },
      signal: options?.signal,
    });
    return parsed(queueJobPageSchema, response.data, "jobs list");
  },
  async getSummary(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/summary`, {
      signal: options?.signal,
    });
    return parsed(jobsSummarySchema, response.data, "jobs summary");
  },
  async retryJob(workspaceId, jobId, options) {
    const path = `${base(workspaceId)}/${pathSegment(jobId)}/retry`;
    const response = await http.post<unknown>(path, null, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsed(jobRetryAcceptedSchema, response.data, "job retry");
  },
};
// The live jobs service: the queue, its summary and the retry through lib/http, each answer parsed with Zod.

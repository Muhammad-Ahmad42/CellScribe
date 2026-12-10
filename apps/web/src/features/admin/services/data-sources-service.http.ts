import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  sourcePageSchema,
  sourceSchema,
  sourceTestAcceptedSchema,
} from "../schemas/data-sources-schema";
import type { DataSourcesService } from "./data-sources-service";

const LIMIT = 50;

const sourcesPath = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/sources`;

const sourcePath = (workspaceId: string, sourceId: string) =>
  `${sourcesPath(workspaceId)}/${pathSegment(sourceId)}`;

const broken = () =>
  appError("defect", { title: "The sources answer broke the contract." });

export const dataSourcesService: DataSourcesService = {
  async list(workspaceId, options) {
    const response = await http.get<unknown>(sourcesPath(workspaceId), {
      params: { limit: LIMIT },
      signal: options?.signal,
    });
    const result = sourcePageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
  async update(workspaceId, sourceId, body, options) {
    const response = await http.patch<unknown>(
      sourcePath(workspaceId, sourceId),
      body,
      { headers: writeHeaders(options) },
    );
    const result = sourceSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
  async test(workspaceId, sourceId, options) {
    const response = await http.post<unknown>(
      `${sourcePath(workspaceId, sourceId)}/test`,
      undefined,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const result = sourceTestAcceptedSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
};
// The live sources service: GET …/sources, PATCH a source with If-Match and its key, POST …/test with its key, parsed with Zod.

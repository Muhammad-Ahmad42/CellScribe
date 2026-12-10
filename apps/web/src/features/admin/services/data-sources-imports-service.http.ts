import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  topologyImportAcceptedSchema,
  topologyImportPageSchema,
  topologyRejectPageSchema,
} from "../schemas/data-sources-import-schema";
import type { DataSourcesImportsService } from "./data-sources-imports-service";

const UPLOAD_TIMEOUT_MS = 600_000;
const REJECTS_LIMIT = 50;

const importsPath = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/topology-imports`;

const broken = () =>
  appError("defect", { title: "The site list answer broke the contract." });

export const dataSourcesImportsService: DataSourcesImportsService = {
  async latest(workspaceId, options) {
    const response = await http.get<unknown>(importsPath(workspaceId), {
      params: { limit: 1 },
      signal: options?.signal,
    });
    const result = topologyImportPageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
  async upload(workspaceId, file, options) {
    const body = new FormData();
    body.append("file", file);
    const { idempotencyKey, signal, onProgress } = options;
    const response = await http.post<unknown>(importsPath(workspaceId), body, {
      headers: writeHeaders({ idempotencyKey, ifMatch: null }),
      signal,
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: ({ progress }) => {
        if (progress !== undefined) onProgress?.(Math.round(progress * 100));
      },
    });
    const result = topologyImportAcceptedSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
  async rejects(workspaceId, importId, cursor) {
    const path = `${importsPath(workspaceId)}/${pathSegment(importId)}/rejects`;
    const params = cursor
      ? { limit: REJECTS_LIMIT, cursor }
      : { limit: REJECTS_LIMIT };
    const response = await http.get<unknown>(path, { params });
    const result = topologyRejectPageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw broken();
  },
};
// The live site list service: GET the last import, POST the file as multipart with its key and progress, GET its rejected rows by cursor.

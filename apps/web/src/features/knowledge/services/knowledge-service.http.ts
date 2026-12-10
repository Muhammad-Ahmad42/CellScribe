import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  knowledgeAcceptedSchema,
  knowledgeCitationPageSchema,
  knowledgePageSchema,
} from "../schemas/knowledge-schema";
import type { KnowledgeService } from "./knowledge-service";

const UPLOAD_TIMEOUT_MS = 600_000;

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/knowledge/documents`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const knowledgeService: KnowledgeService = {
  async listDocuments(workspaceId, filters, options) {
    const { q, kind, cursor, limit } = filters;
    const response = await http.get<unknown>(base(workspaceId), {
      params: { q: q || undefined, kind, cursor, limit },
      signal: options?.signal,
    });
    const parsed = knowledgePageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("documents");
  },
  async addDocument(workspaceId, upload, options) {
    const body = new FormData();
    body.set("title", upload.title);
    body.set("kind", upload.kind);
    body.set("file", upload.file);
    const response = await http.post<unknown>(base(workspaceId), body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: ({ loaded, total }) =>
        options.onProgress?.(total ? (loaded / total) * 100 : 0),
    });
    const parsed = knowledgeAcceptedSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("new document");
  },
  async listCitations(workspaceId, documentId, options) {
    const path = `${base(workspaceId)}/${pathSegment(documentId)}/citations`;
    const response = await http.get<unknown>(path, {
      params: { limit: 50 },
      signal: options?.signal,
    });
    const parsed = knowledgeCitationPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("citations");
  },
};
// The live knowledge service: GET and multipart POST …/knowledge/documents and GET …/citations through lib/http, parsed with Zod.

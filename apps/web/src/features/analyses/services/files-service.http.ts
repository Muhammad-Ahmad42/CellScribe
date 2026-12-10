import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  duplicateProblemSchema,
  fileAcceptedSchema,
  fileStatusSchema,
} from "../schemas/upload-schema";
import {
  type FilesService,
  UPLOAD_TIMEOUT_MS,
  type UploadAnswer,
  type UploadOptions,
} from "./files-service";

const ACCEPTED = 202;
const DUPLICATE = 409;

const filesPath = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/files`;

const broken = (what: string) =>
  appError("defect", { title: `The ${what} answer broke the contract.` });

function bodyOf(file: File, replacesLoadId: string | null | undefined) {
  const body = new FormData();
  body.append("file", file);
  if (replacesLoadId) body.append("replaces_load_id", replacesLoadId);
  return body;
}

function answerOf(status: number, data: unknown): UploadAnswer {
  if (status === DUPLICATE) {
    const problem = duplicateProblemSchema.safeParse(data);
    if (problem.success) {
      return { outcome: "duplicate", existing: problem.data.existing };
    }
    throw appError("conflict", { status, title: "Already loaded" });
  }
  const accepted = fileAcceptedSchema.safeParse(data);
  if (accepted.success)
    return { outcome: "accepted", file: accepted.data.file };
  throw broken("upload");
}

async function uploadFile(
  workspaceId: string,
  file: File,
  options: UploadOptions,
): Promise<UploadAnswer> {
  const { idempotencyKey, replacesLoadId, signal, onProgress } = options;
  const response = await http.post<unknown>(
    filesPath(workspaceId),
    bodyOf(file, replacesLoadId),
    {
      headers: writeHeaders({ idempotencyKey, ifMatch: null }),
      signal,
      timeout: UPLOAD_TIMEOUT_MS,
      validateStatus: (status) => status === ACCEPTED || status === DUPLICATE,
      onUploadProgress: ({ progress }) => {
        if (progress !== undefined) onProgress?.(Math.round(progress * 100));
      },
    },
  );
  return answerOf(response.status, response.data);
}

export const filesService: FilesService = {
  uploadFile,
  async getFile(workspaceId, fileId, options) {
    const response = await http.get<unknown>(
      `${filesPath(workspaceId)}/${pathSegment(fileId)}`,
      { signal: options?.signal },
    );
    const parsed = fileStatusSchema.safeParse(response.data);
    if (parsed.success) return parsed.data;
    throw broken("file");
  },
};
// The live files service: POST …/files as multipart with its key and progress, a 409 duplicate read as an answer, GET …/files/{id}.

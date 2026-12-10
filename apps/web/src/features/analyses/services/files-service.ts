import type { DuplicateExisting, FileStatus } from "../schemas/upload-schema";
import type { ReadOptions } from "./loads-service";

export type UploadAnswer =
  | { outcome: "accepted"; file: FileStatus }
  | { outcome: "duplicate"; existing: DuplicateExisting };

export interface UploadOptions {
  idempotencyKey: string;
  replacesLoadId?: string | null;
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
}

export interface FilesService {
  uploadFile(
    workspaceId: string,
    file: File,
    options: UploadOptions,
  ): Promise<UploadAnswer>;
  getFile(
    workspaceId: string,
    fileId: string,
    options?: ReadOptions,
  ): Promise<FileStatus>;
  subscribe?(listener: (fileId: string) => void): () => void;
}

export const UPLOAD_TIMEOUT_MS = 600_000;
// The files service (E3, O11): send one file with its key and progress, a 409 duplicate as an answer, read a file, the mock's signal.

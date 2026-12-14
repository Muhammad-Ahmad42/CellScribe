import { uploadLimitsMedia_typesValues } from "@cellscribe/contracts";

import type { UploadLimits } from "../schemas/upload-schema";

export const UPLOAD_LIMITS: UploadLimits = {
  media_types: [...uploadLimitsMedia_typesValues],
  max_bytes: 50000000,
  max_files: 10,
};

export type FileCheck = "ready" | "wrong_type" | "too_large";

const EXTENSIONS = [".csv", ".xlsx"];
const BYTES_IN_MB = 1000 * 1000;

export const ACCEPTED_FILES = [...EXTENSIONS, ...UPLOAD_LIMITS.media_types]
  .map(String)
  .join(",");

function hasExtension(name: string) {
  const lower = name.toLowerCase();
  return EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function checkFile(
  file: Pick<File, "name" | "size">,
  limits: UploadLimits = UPLOAD_LIMITS,
): FileCheck {
  if (!hasExtension(file.name) || file.size < 1) return "wrong_type";
  return file.size > limits.max_bytes ? "too_large" : "ready";
}

export function takeFiles<T>(
  files: readonly T[],
  room: number,
): { taken: T[]; overflow: number } {
  const space = Math.max(room, 0);
  return {
    taken: files.slice(0, space),
    overflow: Math.max(files.length - space, 0),
  };
}

export function megabytes(bytes: number): string {
  const size = (bytes / BYTES_IN_MB).toFixed(1);
  return size === "0.0" && bytes > 0 ? "< 0.1" : size;
}
// The browser's checks before a file is sent (E3 §7, P63): CSV or XLSX by name, at most 50 MB, ten at a time, sizes in MB.

import { createHash } from "node:crypto";

import { UPLOADS_SOURCE } from "@/features/admin/mocks/file-formats-sources.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { SeedUpload } from "./seed-load-types";

export const MINUTE = 60_000;
export const DAY = 86_400_000;
const BYTES_PER_ROW = 96;
const FALLBACK_ROWS = 10_000;
const XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const uuid = (kind: number, index: number) =>
  `019a8e00-${kind.toString(16).padStart(4, "0")}-7000-8000-${index.toString(16).padStart(12, "0")}`;

export const stamp = (milliseconds: number) =>
  new Date(milliseconds).toISOString().replace(".000Z", "Z");

const mediaType = (name: string) => (name.endsWith(".csv") ? "text/csv" : XLSX);

export function upload(
  id: string,
  name: string,
  rest: Pick<SeedUpload, "state" | "received_at"> & Partial<SeedUpload>,
  rows: number | null,
): SeedUpload {
  return {
    id,
    workspace: NORTH.id,
    source: UPLOADS_SOURCE,
    name,
    media_type: mediaType(name),
    size_bytes: (rows ?? FALLBACK_ROWS) * BYTES_PER_ROW,
    sha256: createHash("sha256").update(name).digest("hex"),
    failure_code: null,
    failure_trace: null,
    job_id: null,
    ...rest,
  };
}

// Helpers shared by the seed's file rows: keys, timestamps, and an upload row whose size and digest follow its name.

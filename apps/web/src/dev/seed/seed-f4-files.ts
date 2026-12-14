import { jobsFixtures } from "@/features/email-agent/mocks/jobs.fixtures";
import type { QueueJob } from "@/features/email-agent/schemas/job-schema";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { UPLOADS_SOURCE } from "@/features/admin/mocks/file-formats-sources.fixtures";

import { MAP_ID } from "./seed-catalogue";
import type { SeedLoad, SeedUpload } from "./seed-load-types";
import { upload, uuid } from "./seed-load-parts";

const TRACE_LENGTH = 32;
const withFile = jobsFixtures.list.filter((job) => job.file);
const fileIds = new Map(
  withFile.map((job, index) => [job.file?.name ?? "", uuid(3, index + 1)]),
);

export const fileIdFor = (name: string) => fileIds.get(name) ?? null;

function loadOf(job: QueueJob, file: SeedUpload): SeedLoad | null {
  const id = job.file?.load_id;
  if (!id || job.state === "waiting") return null;
  return {
    id,
    workspace: NORTH.id,
    file: file.id,
    source: UPLOADS_SOURCE,
    column_map: MAP_ID,
    state: "failed",
    failure_code: "attempts_exhausted",
    first_day: null,
    last_day: null,
    rows_read: null,
    rows_loaded: null,
    rows_rejected: null,
    cells_expected: null,
    cells_reported: null,
    health_score: null,
    slots: null,
    slash_zero: 0,
    nil: 0,
    started_at: job.started_at ?? job.queued_at,
    finished_at: job.failed_at ?? job.started_at ?? job.queued_at,
  };
}

function fileOf(job: QueueJob, id: string): SeedUpload {
  return upload(
    id,
    job.file?.name ?? "",
    {
      state: "failed",
      received_at: job.queued_at,
      job_id: Number(job.id),
      failure_code: "attempts_exhausted",
      failure_trace: (job.failure?.trace_id ?? "").padEnd(TRACE_LENGTH, "0"),
    },
    null,
  );
}

export const f4Files = () =>
  withFile.map((job) => {
    const file = fileOf(job, fileIdFor(job.file?.name ?? "") ?? "");
    return { file, load: loadOf(job, file) };
  });

// F4's three files of 18 Nov, all settled as failed so no demo file or load holds the source's order or the analyse wait.

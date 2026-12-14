import { jobsFixtures } from "@/features/email-agent/mocks/jobs.fixtures";
import type { QueueJob } from "@/features/email-agent/schemas/job-schema";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { fileIdFor } from "./seed-f4-files";
import type { SeedJob } from "./seed-types";

const KINDS: Readonly<Record<string, string>> = {
  "Load a file": "load",
  "Analyse a day": "analyse",
  "Write notes": "write_notes",
  "Receive a file": "ingest",
  "Process an email": "gate",
  "Build a report": "build_report",
};

const STEPS: Readonly<Record<string, string>> = {
  "Check data health": "scoring_health",
  "Compare with baselines": "compare_baselines",
  "Match fault signatures": "match_signatures",
  "Rank by impact": "rank_impact",
  "Find likely causes": "find_causes",
};

const TARGET_IDS: Readonly<Record<string, string>> = {
  load: "load_id",
  run: "run_id",
  email: "message_id",
  report: "report_id",
};

const slug = (text: string) => text.toLowerCase().replaceAll(" ", "_");

function payloadIds(job: QueueJob): Record<string, string> {
  const ids: Record<string, string> = {};
  const fileId = job.file ? fileIdFor(job.file.name) : null;
  if (fileId) ids.file_id = fileId;
  if (job.file?.load_id) ids.load_id = job.file.load_id;
  if (job.target)
    ids[TARGET_IDS[job.target.kind] ?? `${job.target.kind}_id`] = job.target.id;
  return ids;
}

function seedJob(job: QueueJob): SeedJob {
  return {
    id: Number(job.id),
    workspace: NORTH.id,
    kind: KINDS[job.label] ?? slug(job.label),
    state: job.state,
    step: job.step ? (STEPS[job.step] ?? slug(job.step)) : null,
    attempts: job.attempts,
    max_attempts: job.max_attempts,
    created_at: job.queued_at,
    run_after: job.run_after,
    started_at: job.started_at,
    failed_at: job.failed_at,
    trace: job.failure?.trace_id ?? null,
    payload: payloadIds(job),
  };
}

export const jobs = (): SeedJob[] => jobsFixtures.list.map(seedJob);
// F4's eight jobs of the reference morning as core.job rows: kind and step codes, and payloads of IDs only (B130).

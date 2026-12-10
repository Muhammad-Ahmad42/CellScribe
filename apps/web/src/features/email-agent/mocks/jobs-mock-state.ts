import type { Capability } from "@/config/capabilities";
import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  JobRetryAccepted,
  JobsSummary,
  QueueJob,
} from "../schemas/job-schema";
import { jobsFixtures } from "./jobs.fixtures";
import { failJob, forcedRetryProblem } from "./jobs-problems";
import { REPLY_SOURCE } from "./reply-problems";

const RETRY: Capability = "jobs.retry";
const ORDER = { failed: 0, running: 1, waiting: 2 } as const;

const mock = {
  jobs: structuredClone(jobsFixtures.list),
  version: 0,
  listeners: new Set<() => void>(),
};

export const retryKeys = createMockIdempotency<JobRetryAccepted>();

export function resetMockJobs() {
  mock.jobs = structuredClone(jobsFixtures.list);
  mock.version = 0;
  retryKeys.reset();
}

export function subscribeMockJobs(listener: () => void): () => void {
  mock.listeners.add(listener);
  return () => mock.listeners.delete(listener);
}

function publish(job: QueueJob) {
  mock.version += 1;
  emitMockLiveEvent({
    type: "job.progress",
    resource_type: "job",
    resource_id: job.id,
    version: String(mock.version),
  });
  for (const listener of [...mock.listeners]) listener();
}

const at = (job: QueueJob) =>
  Date.parse(job.failed_at ?? job.started_at ?? job.queued_at);

const ordered = (jobs: readonly QueueJob[]) =>
  [...jobs].sort((a, b) => ORDER[a.state] - ORDER[b.state] || at(a) - at(b));

function member(workspaceId: string) {
  const found = mockMember(workspaceId);
  if (!found || workspaceId !== NORTH.id) return failJob("notFound");
  return found;
}

function asSeenBy(job: QueueJob, can: boolean): QueueJob {
  if (
    job.state !== "failed" ||
    variantFor(REPLY_SOURCE) === "jobsRetryNotAllowed"
  ) {
    return { ...job, allowed_actions: [] };
  }
  if (can) return { ...job, allowed_actions: ["retry"] };
  const roles = CAPABILITY_GRANTS[RETRY].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `Needs the ${roles.join(" or ")} role.`;
  const held = { action: "retry", code: "missing_capability", reason } as const;
  return {
    ...job,
    allowed_actions: [],
    withheld_actions: [{ ...held, required_roles: roles }],
  };
}

export function mockJobs(workspaceId: string): QueueJob[] {
  const can = member(workspaceId).can(RETRY);
  return ordered(mock.jobs).map((job) => asSeenBy(job, can));
}

export function mockJobsSummary(workspaceId: string): JobsSummary {
  member(workspaceId);
  const count = (state: QueueJob["state"]) =>
    mock.jobs.filter((job) => job.state === state).length;
  const waiting = ordered(mock.jobs).filter((job) => job.state === "waiting");
  const files = ordered(mock.jobs).flatMap((job) =>
    job.file && job.state !== "failed"
      ? [
          {
            name: job.file.name,
            load_id: job.file.load_id,
            step: job.step ?? job.label,
            since: job.started_at ?? job.queued_at,
          },
        ]
      : [],
  );
  return {
    running: count("running"),
    waiting: count("waiting"),
    failed: count("failed"),
    oldest_waiting_at: waiting[0]?.queued_at ?? null,
    files_in_progress: files,
    checked_at: new Date(now()).toISOString(),
  };
}

export function retryMockJob(workspaceId: string, jobId: string): QueueJob {
  const can = member(workspaceId).can(RETRY);
  const forced = forcedRetryProblem();
  if (forced) failJob(forced);
  if (!can) failJob("jobsRetryForbidden");
  const job = mock.jobs.find(({ id }) => id === jobId);
  if (!job) return failJob("jobsRetryGone");
  if (job.state !== "failed") return failJob("jobsRetryNotFailed");
  const stamp = new Date(now()).toISOString();
  Object.assign(job, {
    state: "waiting",
    attempts: 0,
    run_after: stamp,
    queued_at: stamp,
    failed_at: null,
    failure: null,
    allowed_actions: [],
  });
  publish(job);
  return asSeenBy(job, can);
}

export function finishMockJob(jobId: string) {
  const job = mock.jobs.find(({ id }) => id === jobId);
  if (!job) return;
  mock.jobs = mock.jobs.filter((each) => each !== job);
  publish(job);
}

export function startMockJob(jobId: string) {
  const job = mock.jobs.find(({ id }) => id === jobId);
  if (!job) return;
  const stamp = new Date(now()).toISOString();
  Object.assign(job, {
    state: "running",
    attempts: job.attempts + 1,
    started_at: stamp,
  });
  publish(job);
}
// Mock only: North's queue as the API holds it: ordered failed, running, waiting; a retry moves a failed job on and raises job.progress.

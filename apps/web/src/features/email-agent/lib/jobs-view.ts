import { formatEither, fillTemplate, pluralTemplate } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";

import type { QueueJob } from "../schemas/job-schema";
import { jobLink, type JobLink } from "./job-target";
import { type JobWhen, whenOf } from "./job-when";
import { type JobLook, jobLook } from "./jobs-look";
import type { JobsWords } from "./jobs-words";

export interface RetryView {
  allowed: boolean;
  reason: string | undefined;
}

export interface JobRowView {
  id: string;
  label: string;
  fileName: string | null;
  link: JobLink | null;
  step: string | null;
  state: JobLook & { key: QueueJob["state"]; word: string };
  attempt: string;
  attemptLine: string;
  when: JobWhen;
  failure: string | null;
  retry: RetryView | null;
  retryName: string;
}

function retryOf(job: QueueJob, words: JobsWords): RetryView | null {
  if (job.state !== "failed") return null;
  if (job.allowed_actions.includes("retry")) {
    return { allowed: true, reason: undefined };
  }
  const held = job.withheld_actions.find(({ action }) => action === "retry");
  if (!held) return null;
  const { required_roles: required } = held;
  const roles = formatEither(required);
  const reason = required.length
    ? fillTemplate(words.needsRoles, { roles })
    : held.reason;
  return { allowed: false, reason };
}

export function rowOf(
  job: QueueJob,
  workspaceId: string,
  clock: ZoneClock,
  words: JobsWords,
): JobRowView {
  const counts = { count: job.attempts, max: job.max_attempts };
  const { failure } = job;
  return {
    id: job.id,
    label: job.label,
    fileName: job.file?.name ?? null,
    link: jobLink(job.target, workspaceId),
    step: job.step,
    state: {
      ...jobLook(job.state),
      key: job.state,
      word: words.pills[job.state],
    },
    attempt: fillTemplate(words.attempt, counts),
    attemptLine: fillTemplate(words.attemptLine, counts),
    when: whenOf(job, clock, words),
    failure: failure
      ? pluralTemplate(words.failure, job.attempts, {
          traceId: failure.trace_id,
        })
      : null,
    retry: retryOf(job, words),
    retryName: fillTemplate(words.retryName, { label: job.label }),
  };
}

// One job's row for F4 (F4 §4, §8): label and its page, file, step, state, attempts, when, the failure line and Retry with its reason.

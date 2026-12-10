import {
  fillTemplate,
  formatClock,
  pluralTemplate,
  type ZoneClock,
  waitingTime,
} from "@/lib/format";

import type { QueueJob } from "../schemas/job-schema";
import type { JobsWords } from "./jobs-words";

export const LONG_WAIT_MINUTES = 10;
const MINUTE_MS = 60 * 1000;

export interface JobWhen {
  text: string;
  spoken: string;
  iso: string;
  long: boolean;
}

function waited(since: string, clock: ZoneClock, words: JobsWords): JobWhen {
  const { unit, count, iso } = waitingTime(since, clock.now);
  const short = fillTemplate(words.time[unit], { count });
  const duration = pluralTemplate(words.time[`${unit}Long`], count);
  const minutes = (clock.now - Date.parse(since)) / MINUTE_MS;
  return {
    text: fillTemplate(words.when.waiting, { duration: short }),
    spoken: fillTemplate(words.when.waiting, { duration }),
    iso,
    long: minutes > LONG_WAIT_MINUTES,
  };
}

function at(template: string, instant: string, clock: ZoneClock): JobWhen {
  const text = fillTemplate(template, {
    time: formatClock(instant, clock.zone),
  });
  return { text, spoken: text, iso: instant, long: false };
}

export function whenOf(
  job: QueueJob,
  clock: ZoneClock,
  words: JobsWords,
): JobWhen {
  if (job.state === "running") {
    return at(words.when.since, job.started_at ?? job.queued_at, clock);
  }
  if (job.state === "failed") {
    return at(words.when.failed, job.failed_at ?? job.queued_at, clock);
  }
  const retryLater = job.attempts > 0 && Date.parse(job.run_after) > clock.now;
  if (retryLater) return at(words.when.retryAt, job.run_after, clock);
  const since = job.attempts > 0 ? job.run_after : job.queued_at;
  return waited(since, clock, words);
}
// A job's When (F4 §4, §6): since, failed or retry-at as a time in the zone, or how long it has waited, long past 10 minutes.

"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { HideWithheld } from "@/components/ui/hide-withheld";
import { useAccess } from "@/lib/session";
import { useZoneClock } from "@/lib/reads";

import { useJobRetry } from "../hooks/use-job-retry";
import { useJobs } from "../hooks/use-jobs";
import { useJobsQuery } from "../hooks/use-jobs-query";
import { usePausedAt } from "../hooks/use-live-pause";
import { useRisingCount } from "../hooks/use-rising-count";
import type { JobsWords } from "../lib/jobs-words";
import { FilesInProgressCard } from "./files-in-progress-card";
import { FailedJobsBanner } from "./jobs-failed-banner";
import { JobsFailure } from "./jobs-failure";
import { JobsPanel } from "./jobs-panel";
import { PausedJobsBanner } from "./jobs-paused-banner";
import { ViewOnlyJobsBanner } from "./jobs-view-only-banner";

export type JobsScreenProps = {
  workspaceId: string;
  words: JobsWords;
  access: AccessWords;
};

export function JobsScreen({ workspaceId, words, access }: JobsScreenProps) {
  const query = useJobsQuery();
  const jobs = useJobs(workspaceId, query.filters);
  const clock = useZoneClock(workspaceId);
  const retry = useJobRetry({
    workspaceId,
    list: jobs.list,
    words,
    refresh: jobs.refresh,
  });
  const canRetry = useAccess({ capability: "jobs.retry" });
  const failed = jobs.summary.data?.failed ?? null;
  const rose = useRisingCount(failed);
  const pausedAt = usePausedAt();
  const { error } = jobs.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <JobsFailure
        {...failure}
        {...{ error, access }}
        onRetry={jobs.retryList}
      />
    );
  }
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      {failed ? (
        <FailedJobsBanner words={words} count={failed} rose={rose} />
      ) : null}
      {pausedAt === null ? null : (
        <PausedJobsBanner
          words={words}
          at={pausedAt}
          zone={clock.zone}
          onRefresh={jobs.refresh}
        />
      )}
      {canRetry ? null : <ViewOnlyJobsBanner words={words} />}
      <div className="flex flex-wrap items-start gap-page-region">
        <HideWithheld when={!canRetry}>
          <JobsPanel
            {...{ workspaceId, words, access, clock, query, jobs, retry }}
          />
        </HideWithheld>
        <FilesInProgressCard
          {...{ workspaceId, words, access, clock }}
          resource={jobs.summary}
          onRetry={jobs.retrySummary}
        />
      </div>
    </>
  );
}
// F4 Processing queue (F4 §4): the header, the banners, the jobs frame and the files in progress; A8 or A9 in place on a 403 or 404.

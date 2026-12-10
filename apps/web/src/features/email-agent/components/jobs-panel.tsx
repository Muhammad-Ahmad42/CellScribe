"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";

import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import { useJobsAnnouncement } from "../hooks/use-jobs-announcement";
import type { useJobRetry } from "../hooks/use-job-retry";
import type { useJobs } from "../hooks/use-jobs";
import type { useJobsQuery } from "../hooks/use-jobs-query";
import type { JobsWords } from "../lib/jobs-words";
import { rowOf } from "../lib/jobs-view";
import { jobListKey } from "../store/jobs-store";
import { JobsBody } from "./jobs-body";
import { JobsToolbar } from "./jobs-toolbar";

type JobsPanelProps = {
  workspaceId: string;
  words: JobsWords;
  access: AccessWords;
  clock: ZoneClock;
  query: ReturnType<typeof useJobsQuery>;
  jobs: ReturnType<typeof useJobs>;
  retry: ReturnType<typeof useJobRetry>;
};

export function JobsPanel(props: JobsPanelProps) {
  const { workspaceId, words, access, clock, query, jobs, retry } = props;
  const titleId = useId();
  const hintId = useId();
  const { resource, more } = jobs;
  const items = resource.data?.items ?? null;
  const rows = (items ?? []).map((job) =>
    rowOf(job, workspaceId, clock, words),
  );
  const key = jobListKey(workspaceId, query.filters);
  const heard = useJobsAnnouncement(items, key, words);
  useMoreFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: words.foot.retry,
    onRetry: jobs.showMore,
  });
  return (
    <Card
      asChild
      padding="none"
      className="flex min-w-0 grow-2 basis-detail-main flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <JobsToolbar
          {...{ words, clock, titleId, hintId }}
          state={query.state}
          counts={jobs.summary.data}
          onState={query.choose}
        />
        <JobsBody
          {...{ words, access, resource, rows, more, hintId }}
          state={query.state}
          pending={retry.pending}
          onClear={query.clear}
          onRetryRead={jobs.retryList}
          onMore={jobs.showMore}
          onRetry={(row) => void retry.retry(row)}
        />
        <p role="status" className="sr-only">
          {heard}
        </p>
      </section>
    </Card>
  );
}
// F4's jobs frame (F4 §4): the toolbar, the body and the one polite line, around one state filter; the toolbar stays while rows reload.

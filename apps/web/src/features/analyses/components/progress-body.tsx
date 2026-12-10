"use client";

import { PartError } from "@/components/feedback/part-error";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame/use-document-title";
import { useZoneClock } from "@/lib/reads";

import { useProgressAnnouncement } from "../hooks/use-progress-announcement";
import { useRun } from "../hooks/use-run";
import { useRunCommands } from "../hooks/use-run-commands";
import { ProgressBanners } from "./progress-banners";
import { ProgressHeader } from "./progress-header";
import type { ProgressPageProps } from "./progress-page";
import { ProgressSkeleton } from "./progress-skeleton";
import { RunFailure } from "./run-failure";
import { RunSteps } from "./run-steps";
import { RunSummaryCard } from "./run-summary-card";

export function ProgressBody(props: ProgressPageProps) {
  const { workspaceId, runId, page, listLabel, words, access } = props;
  const { resource, retry } = useRun(workspaceId, runId);
  const clock = useZoneClock(workspaceId);
  const commands = useRunCommands(workspaceId, runId, words);
  const run = resource.data;
  const heard = useProgressAnnouncement(run, words);
  const day = run ? formatShortDay(run.day) : null;
  useDocumentTitle(day ? fillTemplate(words.document, { day }) : null);
  const { error } = resource;
  if (!run && showsInPlace(error)) {
    const failure = { workspaceId, page, error, access };
    return <RunFailure {...failure} title={words.error} onRetry={retry} />;
  }
  if (!run && resource.status !== "error") return <ProgressSkeleton />;
  return (
    <>
      {run ? (
        <ProgressHeader
          {...{ workspaceId, run, listLabel, clock, words }}
          onCancel={commands.cancel}
        />
      ) : (
        <h1 className="sr-only">{page}</h1>
      )}
      {run ? <ProgressBanners {...{ workspaceId, run, clock, words }} /> : null}
      <div className="flex flex-wrap items-stretch gap-4">
        {run ? (
          <RunSteps
            {...{ workspaceId, run, clock, words }}
            onRetry={commands.retry}
            onRefresh={commands.refresh}
          />
        ) : (
          <PartError
            className="min-w-0 grow-2 basis-detail-main"
            title={words.error}
            error={error}
            access={access}
            onRetry={retry}
          />
        )}
        <RunSummaryCard {...{ workspaceId, run, clock, words }} />
      </div>
      <p role="status" className="sr-only">
        {heard}
      </p>
    </>
  );
}
// E5's run and its parts (E5 §4, §8): the header, banners, Steps and side cards; the error in the Steps card, A8 or A9 in place.

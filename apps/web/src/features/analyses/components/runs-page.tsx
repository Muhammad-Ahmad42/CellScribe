"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";

import { useRuns } from "../hooks/use-runs";
import { useRunsQuery } from "../hooks/use-runs-query";
import type { RunsWords } from "../lib/runs-words";
import type { RunList } from "../store/runs-store";
import { RunFailure } from "./run-failure";
import { RunsPanel } from "./runs-panel";
import { RunsStale } from "./runs-stale";
import { StartAnalysis } from "./start-analysis";

export type RunsPageProps = {
  workspaceId: string;
  words: RunsWords;
  access: AccessWords;
};

function useHeld(list: RunList | null): RunList | null {
  const [held, setHeld] = useState<RunList | null>(null);
  if (list && list !== held) setHeld(list);
  return list ?? held;
}

export function RunsPage({ workspaceId, words, access }: RunsPageProps) {
  const query = useRunsQuery();
  const runs = useRuns(workspaceId, query.filters);
  const clock = useZoneClock(workspaceId);
  const list = useHeld(runs.resource.data);
  const { error } = runs.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <RunFailure {...failure} {...{ error, access }} onRetry={runs.retry} />
    );
  }
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        actions={
          <StartAnalysis
            kind="primary"
            className="max-tablet:w-full"
            workspaceId={workspaceId}
            label={words.start}
            list={list}
          />
        }
        className="max-tablet:[&>div:last-child]:w-full"
      />
      {list?.stale ? (
        <RunsStale stale={list.stale} words={words} clock={clock} />
      ) : null}
      <RunsPanel {...{ workspaceId, words, access, clock, query, runs }} />
    </>
  );
}
// E1 Analyses (E1 §4): the header with "Start analysis", the stale banner and the runs frame; A8 or A9 in place on a 403 or 404.

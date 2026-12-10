"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";

import { useFailureToast } from "../hooks/use-failure-toast";
import { useRunsAnnouncement } from "../hooks/use-runs-announcement";
import type { useRunsQuery } from "../hooks/use-runs-query";
import type { useRuns } from "../hooks/use-runs";
import { rowOf } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { runListKey } from "../store/runs-store";
import { RunsBody } from "./runs-body";
import { RunsToolbar } from "./runs-toolbar";

type RunsPanelProps = {
  workspaceId: string;
  words: RunsWords;
  access: AccessWords;
  clock: ZoneClock;
  query: ReturnType<typeof useRunsQuery>;
  runs: ReturnType<typeof useRuns>;
};

export function RunsPanel(props: RunsPanelProps) {
  const { workspaceId, words, access, clock, query, runs } = props;
  const titleId = useId();
  const { resource, more } = runs;
  const items = resource.data?.items ?? null;
  const key = runListKey(workspaceId, query.filters);
  const rows = (items ?? []).map((item) =>
    rowOf(item, workspaceId, clock, words),
  );
  const heard = useRunsAnnouncement(items, key, words);
  useFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: words.foot.retry,
    onRetry: runs.showMore,
  });
  const { view } = query;
  return (
    <Card
      asChild
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <RunsToolbar
          titleId={titleId}
          words={words}
          clock={clock}
          state={view.state}
          triggers={view.trigger}
          day={view.day}
          filtered={query.filtered}
          onState={query.chooseState}
          onTrigger={query.toggleTrigger}
          onDay={query.chooseDay}
          onClear={query.clear}
        />
        <RunsBody
          {...{ workspaceId, words, access, resource, rows, more }}
          filtered={query.filtered}
          onClear={query.clear}
          onRetry={runs.retry}
          onMore={runs.showMore}
        />
        <p role="status" className="sr-only">
          {heard}
        </p>
      </section>
    </Card>
  );
}
// E1's frame (E1 §4): the toolbar, the body and the one polite line, around one set of filters; the toolbar stays while rows reload.

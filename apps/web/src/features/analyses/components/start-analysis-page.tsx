"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { useRead } from "@/lib/reads";

import { useStartQuery } from "../hooks/use-start-analysis";
import { useStartReads } from "../hooks/use-start-reads";
import { startBaseline } from "../lib/start-values";
import type { StartPageWords } from "../lib/start-words";
import { runSource } from "../store/run-store";
import { AnalysisStepsCard } from "./analysis-steps-card";
import { StartAnalysisForm } from "./start-analysis-form";
import { StartAnalysisHeader } from "./start-analysis-header";
import { StartAnalysisSkeleton } from "./start-analysis-skeleton";

export type StartAnalysisPageProps = {
  workspaceId: string;
  words: StartPageWords;
  access: AccessWords;
};

export function StartAnalysisPage(props: StartAnalysisPageProps) {
  const { workspaceId, words, access } = props;
  const { days, groups, kpis } = useStartReads(workspaceId);
  const { query, dropExclude } = useStartQuery();
  const [excluded] = useState(() => query.exclude ?? []);
  const copied = useRead(
    runSource(workspaceId, query.run ?? "none"),
    Boolean(query.run),
  );
  const error = days.resource.error ?? kpis.resource.error;
  const header = (
    <StartAnalysisHeader workspaceId={workspaceId} words={words} />
  );
  if (showsInPlace(error)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        page={words.title}
        error={error}
        access={access}
      />
    );
  }
  const page = days.resource.data;
  const catalogue = kpis.resource.data;
  const retry = () => {
    days.retry();
    kpis.retry();
  };
  const waitingRun =
    Boolean(query.run) && ["idle", "loading"].includes(copied.resource.status);
  let body = <StartAnalysisSkeleton />;
  if (error && (!page || !catalogue)) {
    body = (
      <PartError
        title={words.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  } else if (page && catalogue && !waitingRun) {
    const baseline = startBaseline(page, query, copied.resource.data);
    body = (
      <div className="flex flex-wrap items-start gap-page-region">
        <StartAnalysisForm
          workspaceId={workspaceId}
          words={words}
          days={page}
          groups={groups}
          kpis={catalogue}
          baseline={baseline}
          excluded={query.exclude ? excluded : []}
          onInclude={dropExclude}
        />
        <AnalysisStepsCard workspaceId={workspaceId} words={words.side} />
      </div>
    );
  }
  return (
    <>
      {header}
      {body}
    </>
  );
}
// E2 Start analysis (E2 §4, §8): the header, the form beside what the analysis does, its skeleton, its error with Retry, or A8 in place.

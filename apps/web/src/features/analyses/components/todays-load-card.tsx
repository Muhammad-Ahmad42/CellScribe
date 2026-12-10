"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useLatestLoad } from "../hooks/use-latest-load";
import type { AnalysesWords } from "../lib/analyses-words";
import { arrivedToday, linkOf, pillOf } from "../lib/load-view";
import { LoadCardBody } from "./load-card-body";
import { LoadCardSkeleton } from "./load-card-skeleton";
import { LoadPill } from "./load-pill";
import { SummaryCard } from "./summary-card";

export type TodaysLoadCardProps = {
  workspaceId: string;
  words: AnalysesWords["load"];
  access: AccessWords;
};

export function TodaysLoadCard({
  workspaceId,
  words,
  access,
}: TodaysLoadCardProps) {
  const canOpenRun = useCan("analyses.read");
  const { resource, retry } = useLatestLoad(workspaceId);
  const clock = useZoneClock(workspaceId);
  const titleId = useId();
  if (resource.error?.kind === "permission") return null;
  const load = resource.data?.data[0];
  if (resource.status === "error") {
    return (
      <PartError
        className="min-h-summary-card-min"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!load) {
    if (resource.status === "empty") return null;
    return <LoadCardSkeleton title={words.today} />;
  }
  return (
    <SummaryCard
      titleId={titleId}
      title={arrivedToday(load, clock) ? words.today : words.latest}
      end={<LoadPill pill={pillOf(load, clock.zone, words)} />}
    >
      <LoadCardBody
        workspaceId={workspaceId}
        load={load}
        link={linkOf(load, words)}
        canOpenRun={canOpenRun}
        words={words}
      />
    </SummaryCard>
  );
}
// D1's "Today's load" card (D1 §4.2, §8): pill, ring and lines from the newest load, its own error and skeleton; its chunk gates it.

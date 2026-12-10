"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { useZoneClock } from "@/lib/reads";

import { useReport } from "../hooks/use-reports";
import { cardPill } from "../lib/report-view";
import type { ReportsWords } from "../lib/reports-words";
import { ReportSummaryBody } from "./report-summary-body";

export type ReportSummaryCardProps = {
  workspaceId: string;
  reportId: string | null | undefined;
  words: ReportsWords;
  access: AccessWords;
};

const FRAME = "grow basis-split-side wide:not-only:max-w-split-side-wide";

export function ReportSummaryCard({
  workspaceId,
  reportId,
  words,
  access,
}: ReportSummaryCardProps) {
  const { resource, retry } = useReport(
    workspaceId,
    reportId ?? "none",
    typeof reportId === "string",
  );
  const clock = useZoneClock(workspaceId);
  const titleId = useId();
  if (resource.error?.kind === "permission") return null;
  const { card } = words;
  if (typeof reportId === "string" && resource.status === "error") {
    return (
      <PartError
        className={FRAME}
        title={card.error}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  const report = typeof reportId === "string" ? resource.data : null;
  const pill = report ? cardPill(report, clock.zone, words) : null;
  return (
    <Card asChild padding="side" className={FRAME}>
      <section
        aria-labelledby={titleId}
        aria-busy={reportId !== null && !report ? true : undefined}
        className="flex flex-col gap-card-loose"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-card-heading">
            {card.title}
          </h2>
          {pill ? (
            <Pill tone={pill.tone} icon={pill.icon}>
              {pill.text}
            </Pill>
          ) : null}
        </div>
        {reportId === null ? (
          <p className="text-secondary text-text-muted">{card.none}</p>
        ) : report ? (
          <ReportSummaryBody
            workspaceId={workspaceId}
            report={report}
            zone={clock.zone}
            words={words}
            access={access}
          />
        ) : (
          <>
            <Skeleton className="size-icon-tile" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="mt-auto h-8 w-1/2" />
          </>
        )}
      </section>
    </Card>
  );
}
// E6's report card (E6 §4.1, §8): its pill, title, list, counts and sending lines with the downloads, "No report" when the run has none.

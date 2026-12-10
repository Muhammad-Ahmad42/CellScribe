"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { clockGlyph, fileTextGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useLatestReport } from "../hooks/use-reports";
import { nextSendOf } from "../lib/report-view";
import type { ReportsWords } from "../lib/reports-words";
import { LatestReportBody } from "./latest-report-body";

export type LatestReportCardProps = {
  workspaceId: string;
  words: ReportsWords;
  access: AccessWords;
};

const FRAME = "min-h-summary-card-min";

export function LatestReportCard({
  workspaceId,
  words,
  access,
}: LatestReportCardProps) {
  const { resource, retry } = useLatestReport(workspaceId);
  const clock = useZoneClock(workspaceId);
  const canOpenSchedules = useCan("schedules.read");
  const router = useRouter();
  const titleId = useId();
  if (resource.error?.kind === "permission") return null;
  const { latest } = words;
  if (resource.status === "error") {
    return (
      <PartError
        className={FRAME}
        title={latest.error}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (resource.status === "empty") {
    const schedules = hrefFor("settings.schedules", { workspaceId });
    const action = canOpenSchedules
      ? {
          actionLabel: latest.emptyAction,
          onAction: () => router.push(schedules),
        }
      : {};
    return (
      <EmptyState
        className={FRAME}
        label={latest.title}
        title={latest.emptyTitle}
        description={latest.emptyLine}
        {...action}
      />
    );
  }
  const report = resource.data?.data[0];
  const end = !report ? null : report.status === "generating" ? (
    <Pill tone="neutral" icon={clockGlyph}>
      {words.status.building}
    </Pill>
  ) : (
    <span className="text-meta-inline text-text-muted tabular-nums">
      {nextSendOf(report, clock, latest)}
    </span>
  );
  return (
    <Card asChild padding="screen">
      <section
        aria-labelledby={titleId}
        aria-busy={report ? undefined : true}
        className={`flex flex-col gap-card-tight ${FRAME}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="flex items-center gap-2 text-card-heading">
            <Icon glyph={fileTextGlyph} size="lg" className="text-primary-text" />
            {latest.title}
          </h2>
          {end}
        </div>
        {report ? (
          <LatestReportBody
            workspaceId={workspaceId}
            report={report}
            zone={clock.zone}
            words={words}
            access={access}
          />
        ) : (
          <>
            <Skeleton className="size-icon-tile" />
            <Skeleton className="mt-auto h-8 w-1/2" />
          </>
        )}
      </section>
    </Card>
  );
}
// D1's "Latest report" card (D1 §4.2, §8): the next send, the report with its downloads, its empty, error and skeleton; gated by its chunk.

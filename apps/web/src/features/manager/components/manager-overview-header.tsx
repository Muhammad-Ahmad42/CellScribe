"use client";

import Link from "next/link";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import {
  fillTemplate,
  formatLongDate,
  formatShortDay,
  zoneOffset,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";

import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { ManagerOverview } from "../schemas/manager-overview-schema";

type HeaderProps = {
  workspaceId: string;
  overview: ManagerOverview | null;
  pending: boolean;
  words: ManagerOverviewWords;
};

export function ManagerOverviewHeader({
  workspaceId,
  overview,
  pending,
  words,
}: HeaderProps) {
  const { zone, now } = useZoneClock(workspaceId);
  const template = overview?.day ? words.line : words.lineNoDay;
  const line = overview ? (
    <DeferredTooltip
      side="bottom"
      content={fillTemplate(words.zone.tip, {
        zone,
        offset: zoneOffset(zone, now),
      })}
    >
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {fillTemplate(template, {
          date: formatLongDate(now, zone),
          workspace: overview.workspace_name,
          day: overview.day ? formatShortDay(overview.day) : "",
        })}
        <VisuallyHidden>
          {fillTemplate(words.zone.hidden, { zone })}
        </VisuallyHidden>
      </span>
    </DeferredTooltip>
  ) : pending ? (
    <Skeleton className="h-3 w-2/3" />
  ) : null;
  return (
    <PageHeader
      title={words.title}
      description={line}
      actions={
        <>
          <Button asChild kind="secondary">
            <Link href={hrefFor("manager.workload", { workspaceId })}>
              {words.workload}
            </Link>
          </Button>
          <Button asChild kind="secondary">
            <Link href={hrefFor("manager.operations", { workspaceId })}>
              {words.operations}
            </Link>
          </Button>
        </>
      }
    />
  );
}
// H1's page header (H1 §4, §8): the title, the dated line in the workspace's zone with its tooltip, and the links to H2 and H3.

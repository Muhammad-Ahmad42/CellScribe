"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";

import { useRun } from "../hooks/use-run";
import type { AnalysesWords } from "../lib/analyses-words";
import { crumbOf, metaOf, titleOf } from "../lib/run-view";
import { RunHeaderSkeleton } from "./run-header-skeleton";
import { ZoneLine } from "./zone-line";

export type RunResultsHeaderProps = {
  workspaceId: string;
  runId: string;
  listLabel: string;
  words: Pick<AnalysesWords, "run" | "load">;
  actions?: ReactNode;
};

const PHONE_ACTIONS = "max-tablet:[&>div:last-child>div:last-child]:w-full";

export function RunResultsHeader({
  workspaceId,
  runId,
  listLabel,
  words,
  actions,
}: RunResultsHeaderProps) {
  const { resource } = useRun(workspaceId, runId);
  const clock = useZoneClock(workspaceId);
  const run = resource.data;
  if (!run) return <RunHeaderSkeleton />;
  const list = {
    label: listLabel,
    href: hrefFor("analyses.list", { workspaceId }),
  };
  const trail = (
    <Breadcrumbs
      label={words.run.crumbs}
      items={[list, { label: crumbOf(run, words.run) }]}
      link={Link}
    />
  );
  return (
    <PageHeader
      crumbs={trail}
      title={titleOf(run, words.run)}
      description={
        <ZoneLine
          clock={clock}
          tip={words.run.zoneTip}
          hidden={words.run.zoneHidden}
        >
          {metaOf(run, clock, words.run, words.load)}
        </ZoneLine>
      }
      actions={actions}
      className={PHONE_ACTIONS}
    />
  );
}
// E6's header (E6 §4.1): "Analyses / Daily load · 17 Nov", the title, the meta line naming its zone, and the report's actions.

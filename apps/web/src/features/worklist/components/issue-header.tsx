"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { SeverityPill } from "@/components/ui/severity-pill";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { now } from "@/lib/clock";
import { zoneOffset } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { dayText, fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { HeaderActions } from "./issue-header-actions";

type IssueHeaderProps = {
  workspaceId: string;
  issue: Issue;
  zone: string;
  words: IssueWords;
};

function metaOf(issue: Issue, own: IssueWords["own"]): string {
  const { cell, episode } = issue;
  const place = [
    cell.site === null ? null : fillWords(own.site, { site: cell.site }),
    cell.sector === null
      ? null
      : fillWords(own.sector, { sector: cell.sector }),
  ];
  return [
    dayText(issue.day),
    place.filter(Boolean).join(", "),
    cell.band,
    episode ? fillWords(own.episodeMeta, { name: episode.name }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function IssueHeader({
  workspaceId,
  issue,
  zone,
  words,
}: IssueHeaderProps) {
  const { own, shared } = words;
  const meta = metaOf(issue, own);
  const offset = zoneOffset(zone, now());
  const zoneLine = fillWords(own.zone, { zone, offset });
  const crumbs = [
    { label: own.analyses, href: hrefFor("analyses.list", { workspaceId }) },
    {
      label: fillWords(own.runKind[issue.run.kind], {
        day: dayText(issue.run.day),
      }),
      href: hrefFor("analyses.results", { workspaceId, runId: issue.run.id }),
    },
    { label: issue.cell.name },
  ];
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={own.crumbs} items={crumbs} link={Link} />}
      title={fillWords(own.title, {
        cell: issue.cell.name,
        kpi: issue.kpi.name,
      })}
      marksGap="wide"
      marks={
        <SeverityPill
          ground
          severity={issue.severity}
          words={shared.severity}
        />
      }
      description={
        <DeferredTooltip content={zoneLine} side="bottom">
          <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
            {meta}
            <VisuallyHidden>
              {fillWords(own.zoneHidden, { zone })}
            </VisuallyHidden>
          </span>
        </DeferredTooltip>
      }
      actions={
        <HeaderActions workspaceId={workspaceId} issue={issue} words={words} />
      }
    />
  );
}
// D4's header (D4 §4.1): the crumbs to E1 and E6, the cell and KPI, severity and the meta line with its zone, and the V1 actions.

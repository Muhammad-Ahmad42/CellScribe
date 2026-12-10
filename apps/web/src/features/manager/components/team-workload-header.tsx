"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatLongDate, zoneOffset } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";
import { useWorkspace } from "@/lib/session";

import type { TeamWorkloadWords } from "../lib/team-workload-words";

type HeaderProps = { workspaceId: string; words: TeamWorkloadWords };

export function TeamWorkloadHeader({ workspaceId, words }: HeaderProps) {
  const { zone, now } = useZoneClock(workspaceId);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const line = (
    <DeferredTooltip
      side="bottom"
      content={fillTemplate(words.zone.tip, {
        zone,
        offset: zoneOffset(zone, now),
      })}
    >
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {fillTemplate(words.line, {
          date: formatLongDate(now, zone),
          workspace,
        })}
        <VisuallyHidden>
          {fillTemplate(words.zone.hidden, { zone })}
        </VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
  const trail = (
    <Breadcrumbs
      label={words.crumbs}
      items={[
        {
          label: words.overview,
          href: hrefFor("manager.overview", { workspaceId }),
        },
        { label: words.title },
      ]}
      link={Link}
    />
  );
  return <PageHeader crumbs={trail} title={words.title} description={line} />;
}
// H2's page header (H2 §4): the crumbs Manager and Team workload, the title and the dated line in the workspace's zone with its tooltip.

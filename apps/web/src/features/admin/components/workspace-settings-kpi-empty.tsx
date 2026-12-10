"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";

type WorkspaceSettingsKpiEmptyProps = {
  workspaceId: string;
  words: WorkspaceSettingsWords["kpis"];
};

export function WorkspaceSettingsKpiEmpty({
  workspaceId,
  words,
}: WorkspaceSettingsKpiEmptyProps) {
  const canOpen = useCan("sources.read");
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline py-card-block">
      <span className="font-semibold">{words.emptyTitle}</span>
      <span className="text-meta text-text-muted">{words.emptyLine}</span>
      {canOpen ? (
        <Button asChild size="sm">
          <Link href={hrefFor("settings.fileFormats", { workspaceId })}>
            {words.emptyAction}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
// J6's empty KPI table (J6 §8): "No KPIs yet", why, and the way to file formats and mapping (J8) for those who may open it.

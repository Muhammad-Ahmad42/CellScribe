"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { fileTextGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";
import { useCan, useWorkspace } from "@/lib/session";
import type { LoadStatus } from "@/lib/store";

import { useLatestLoad } from "../hooks/use-latest-load";
import type { AnalysesWords } from "../lib/analyses-words";
import { arrivedToday } from "../lib/load-view";

type OpenTodaysReportProps = {
  workspaceId: string;
  words: AnalysesWords["openReport"];
  noAccess: string;
};

type ReportWords = AnalysesWords["openReport"];

function reasonOf(
  status: LoadStatus,
  arrived: boolean,
  words: ReportWords,
): string | undefined {
  if (status === "error") return words.failed;
  if (status === "loading" || status === "idle") return undefined;
  return arrived ? words.noRun : words.notArrived;
}

export function OpenTodaysReport({
  workspaceId,
  words,
  noAccess,
}: OpenTodaysReportProps) {
  const canRead = useCan("analyses.read");
  const canLoad = useCan("loads.read");
  const { resource } = useLatestLoad(workspaceId, canLoad);
  const clock = useZoneClock(workspaceId);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const load = resource.data?.data[0];
  const arrived = load ? arrivedToday(load, clock) : false;
  const run = load && arrived ? load.run : null;
  if (canRead && run) {
    return (
      <Button asChild kind="primary" className="max-tablet:w-full">
        <Link
          href={hrefFor("analyses.results", { workspaceId, runId: run.id })}
        >
          <Icon glyph={fileTextGlyph} />
          {words.label}
        </Link>
      </Button>
    );
  }
  const reason = canRead
    ? reasonOf(resource.status, arrived, words)
    : fillTemplate(noAccess, { workspace });
  return (
    <ActionButton
      allowed={false}
      reason={reason}
      kind="primary"
      icon={fileTextGlyph}
      className="max-tablet:w-full"
    >
      {words.label}
    </ActionButton>
  );
}
// D1's "Open today's report": E6 for the run of today's load, else disabled with why (not arrived yet, or the load failed to read).

"use client";

import { useRouter } from "next/navigation";

import { ActionButton } from "@/components/ui/action-button";
import {
  NewReport,
  type NewReportWords,
  useNewReportOpener,
} from "@/features/reports";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useWorkspace } from "@/lib/session";

export type EpisodeAddToReportProps = {
  workspaceId: string;
  label: string;
  noAccess: string;
  words: NewReportWords;
};

export function EpisodeAddToReport(props: EpisodeAddToReportProps) {
  const { workspaceId, label, words } = props;
  const router = useRouter();
  const allowed = useCan("reports.create");
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const opener = useNewReportOpener();
  return (
    <>
      <ActionButton
        kind="secondary"
        allowed={allowed}
        reason={fillTemplate(props.noAccess, { workspace })}
        className="max-tablet:w-full"
        onClick={(event) => opener.open(event.currentTarget)}
      >
        {label}
      </ActionButton>
      <NewReport
        open={opener.opened}
        workspaceId={workspaceId}
        words={words}
        onClose={opener.close}
        onCreated={opener.created}
        onOpenReport={(reportId) =>
          router.push(hrefFor("reports.preview", { workspaceId, reportId }))
        }
        onOpenLists={() => {
          opener.close();
          router.push(hrefFor("settings.recipientLists", { workspaceId }));
        }}
      />
    </>
  );
}
// D3's "Add to report" placed by the route (D3 Q1 (a)): O10 from the reports feature over the episode, focus back on close.

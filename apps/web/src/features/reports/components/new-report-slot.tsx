"use client";

import { useRouter } from "next/navigation";

import { hrefFor } from "@/lib/navigation";

import type { NewReportWords } from "../lib/new-report-words";
import type { ReportCreated } from "../schemas/report-created-schema";
import { NewReport } from "./new-report";

export type NewReportSlotProps = {
  workspaceId: string;
  words: NewReportWords;
  open: boolean;
  onClose: () => void;
  onCreated: (created: ReportCreated) => void;
};

export function NewReportSlot(props: NewReportSlotProps) {
  const { workspaceId, ...rest } = props;
  const router = useRouter();
  return (
    <NewReport
      workspaceId={workspaceId}
      {...rest}
      onOpenReport={(reportId) =>
        router.push(hrefFor("reports.preview", { workspaceId, reportId }))
      }
      onOpenLists={() => {
        props.onClose();
        router.push(hrefFor("settings.recipientLists", { workspaceId }));
      }}
    />
  );
}
// O10 on G1 (G1 §9): the drawer over the list, its toast's "Open the report" going to G2 and "Open recipient lists" to J11.

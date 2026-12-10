"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Gate } from "@/lib/permissions";
import { hrefFor } from "@/lib/navigation";

import type { ReportListWords } from "../lib/report-list-words";
import { CreateReportButton } from "./create-report-button";

type ReportsListActionsProps = {
  workspaceId: string;
  words: ReportListWords;
  onCreate: () => void;
};

const PHONE = "max-tablet:w-full";

export function ReportsListActions(props: ReportsListActionsProps) {
  const { workspaceId, words, onCreate } = props;
  return (
    <>
      <Gate capability="compliance_packs.read" flag="compliance_packs">
        <Button asChild kind="secondary" className={PHONE}>
          <Link href={hrefFor("reports.compliancePacks", { workspaceId })}>
            {words.packs}
          </Link>
        </Button>
      </Gate>
      <Gate capability="schedules.read">
        <Button asChild kind="secondary" className={PHONE}>
          <Link href={hrefFor("settings.schedules", { workspaceId })}>
            {words.schedules}
          </Link>
        </Button>
      </Gate>
      <CreateReportButton
        kind="primary"
        className={PHONE}
        label={words.create}
        reason={words.createReason}
        onCreate={onCreate}
      />
    </>
  );
}
// G1's header buttons (G1 §4, §7): "Open compliance packs" in V1, "Open schedules", and the primary "Create a report".

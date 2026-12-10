"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { RunList } from "../store/runs-store";

type StartAnalysisProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "className"
> & {
  workspaceId: string;
  label: string;
  list: Pick<RunList, "allowedActions" | "withheldActions"> | null;
};

export function StartAnalysis(props: StartAnalysisProps) {
  const { workspaceId, label, list, ...look } = props;
  const allowed = list?.allowedActions.includes("start") ?? false;
  if (allowed) {
    return (
      <Button asChild {...look}>
        <Link href={hrefFor("analyses.start", { workspaceId })}>{label}</Link>
      </Button>
    );
  }
  const reason = list?.withheldActions.find(({ action }) => action === "start");
  return (
    <ActionButton allowed={false} reason={reason?.reason} {...look}>
      {label}
    </ActionButton>
  );
}
// "Start analysis" (E1 §7): a link to E2 when the list allows it, else aria-disabled and focusable with the API's reason.

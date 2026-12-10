"use client";

import type { ComponentProps } from "react";

import { ActionButton } from "@/components/ui/action-button";
import type { Button } from "@/components/ui/button";
import { useCan } from "@/lib/session";

type CreateReportButtonProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "className"
> & {
  label: string;
  reason: string;
  onCreate: () => void;
};

export function CreateReportButton(props: CreateReportButtonProps) {
  const { label, reason, onCreate, ...look } = props;
  const allowed = useCan("reports.create");
  return (
    <ActionButton
      allowed={allowed}
      reason={reason}
      onClick={onCreate}
      {...look}
    >
      {label}
    </ActionButton>
  );
}
// "Create a report" (G1 §7): opens O10 with reports.create; without it aria-disabled and focusable, with the roles that hold it.

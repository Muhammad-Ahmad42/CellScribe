"use client";

import type { ComponentProps } from "react";

import { ActionButton } from "@/components/ui/action-button";
import type { Button } from "@/components/ui/button";

type DevicesIssueButtonProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "className"
> & {
  label: string;
  allowed: boolean;
  reason: string | undefined;
  onIssue: () => void;
};

export function DevicesIssueButton(props: DevicesIssueButtonProps) {
  const { label, allowed, reason, onIssue, ...look } = props;
  return (
    <ActionButton
      allowed={allowed}
      reason={reason}
      onClick={onIssue}
      data-devices-issue
      {...look}
    >
      {label}
    </ActionButton>
  );
}
// "Issue a code" (J16 §7): opens the panel when the page reports it allowed; else aria-disabled and focusable with the API's reason.

"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

type DeploymentHealthLinkProps = {
  workspaceId: string | null;
  allowed: boolean;
  label: string;
  reason: string;
};

export function DeploymentHealthLink(props: DeploymentHealthLinkProps) {
  const { workspaceId, allowed, label, reason } = props;
  const className = "-ms-3 self-start";
  if (allowed && workspaceId) {
    const href = hrefFor("settings.serviceHealth", { workspaceId });
    return (
      <Button asChild kind="tertiary" size="sm" className={className}>
        <Link href={href}>{label}</Link>
      </Button>
    );
  }
  return (
    <ActionButton
      kind="tertiary"
      size="sm"
      className={className}
      allowed={false}
      reason={reason}
    >
      {label}
    </ActionButton>
  );
}
// J17's "Open service health" (J17 §7): a small tertiary link to J21 for the last workspace, or disabled with its reason.

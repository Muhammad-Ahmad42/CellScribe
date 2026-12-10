"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

type GatedLinkProps = {
  allowed: boolean;
  href: string;
  label: string;
  reason: string | null;
  className?: string;
};

export function DataSourcesGatedLink(props: GatedLinkProps) {
  const { allowed, href, label, reason, className } = props;
  if (allowed) {
    return (
      <Button asChild kind="tertiary" size="sm" className={className}>
        <Link href={href}>{label}</Link>
      </Button>
    );
  }
  if (reason === null) return null;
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
// A small tertiary link to another page (J7 §7): open when the role may, else disabled with its reason, or hidden with no reason.

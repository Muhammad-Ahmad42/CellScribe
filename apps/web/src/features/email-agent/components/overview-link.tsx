"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

type OverviewLinkProps = {
  href: string;
  allowed: boolean;
  reason?: string;
  name?: string;
  className?: string;
  children: ReactNode;
};

export function OverviewLink(props: OverviewLinkProps) {
  const { href, allowed, reason, name, className, children } = props;
  if (!allowed) {
    if (reason === undefined) return null;
    return (
      <ActionButton
        allowed={false}
        reason={reason}
        kind="tertiary"
        size="sm"
        className={className}
      >
        {children}
      </ActionButton>
    );
  }
  return (
    <Button asChild kind="tertiary" size="sm" className={className}>
      <Link href={href} aria-label={name}>
        {children}
      </Link>
    </Button>
  );
}
// A small tertiary link that needs a capability (F1 §7): hidden without it, or disabled with its reason when a reason is given.

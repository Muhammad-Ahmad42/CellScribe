"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

type GatedSmallLinkProps = {
  href: string;
  allowed: boolean;
  reason: string;
  className?: string;
  children: ReactNode;
};

export function GatedSmallLink(props: GatedSmallLinkProps) {
  const { href, allowed, reason, className, children } = props;
  if (!allowed) {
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
      <Link href={href}>{children}</Link>
    </Button>
  );
}
// A small tertiary link that needs a capability (06 §8, P194): without it, disabled but focusable, with the web's own reason.

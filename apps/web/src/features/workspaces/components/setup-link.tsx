"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

type SetupLinkProps = Pick<
  ComponentProps<typeof Button>,
  "id" | "kind" | "size" | "className" | "aria-labelledby"
> & {
  href: string | null;
  reason: string | undefined;
  children: ReactNode;
};

export function SetupLink({ href, reason, children, ...look }: SetupLinkProps) {
  if (href === null || reason !== undefined) {
    return (
      <ActionButton allowed={false} reason={reason} {...look}>
        {children}
      </ActionButton>
    );
  }
  return (
    <Button asChild {...look}>
      <Link href={href}>{children}</Link>
    </Button>
  );
}
// A link that looks like a button (06 §8; B5 §7): held back with its reason, still focusable, when it may not open.

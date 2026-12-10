"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { type CapabilityRule, useCan } from "@/lib/session";

type ServiceHealthLinkProps = {
  href: string;
  capability: CapabilityRule;
  name?: string;
  className?: string;
  children: ReactNode;
};

export function ServiceHealthLink(props: ServiceHealthLinkProps) {
  const { href, capability, name, className, children } = props;
  if (!useCan(capability)) return null;
  return (
    <Button
      asChild
      kind="tertiary"
      size="sm"
      className={className ?? "-ms-3 self-start"}
    >
      <Link href={href} aria-label={name}>
        {children}
        <Icon glyph={chevronRightGlyph} />
      </Link>
    </Button>
  );
}
// A small tertiary link of J21 to another page (J21 §7), with its chevron; hidden when the person can't open that page.

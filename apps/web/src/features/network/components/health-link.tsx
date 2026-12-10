"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import type { Capability } from "@/config/capabilities";
import { useCan } from "@/lib/session";

type HealthLinkProps = {
  href: string;
  label: string;
  capability: Capability;
  reason: string;
  chevron?: boolean;
  className?: string;
};

export function HealthLink(props: HealthLinkProps) {
  const { href, label, capability, reason, chevron, className } = props;
  const allowed = useCan(capability);
  if (!allowed) {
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
  return (
    <Button asChild kind="tertiary" size="sm" className={className}>
      <Link href={href}>
        {label}
        {chevron ? <Icon glyph={chevronRightGlyph} /> : null}
      </Link>
    </Button>
  );
}
// A tertiary link to another page that stays focusable and says why when the role lacks its capability (06 §8): D6's header and banners.

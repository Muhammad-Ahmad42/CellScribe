"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import type { Capability } from "@/config/capabilities";
import type { FlagName } from "@/config/flags";
import { fillTemplate } from "@/lib/format";
import { useAccess, useWorkspace } from "@/lib/session";

type SessionGatedLinkProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "className"
> & {
  workspaceId: string;
  capability: Capability;
  flag?: FlagName;
  href: string;
  denied: string;
  children: ReactNode;
};

export function SessionGatedLink(props: SessionGatedLinkProps) {
  const { workspaceId, capability, flag, href, denied, children, ...look } =
    props;
  const scope = { workspaceId };
  const shown = useAccess({ flag, scope });
  const allowed = useAccess({ capability, scope });
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  if (!shown) return null;
  if (!allowed) {
    const reason = fillTemplate(denied, { workspace });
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
// A link drawn as a button that needs a capability (K14 §7): without it, disabled but focusable, with its reason.

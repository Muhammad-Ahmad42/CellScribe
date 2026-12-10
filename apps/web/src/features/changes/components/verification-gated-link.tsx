"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import type { Capability } from "@/config/capabilities";
import { useCan, useWorkspace } from "@/lib/session";

import { fill } from "../lib/verification-figures";
import type { VerificationWords } from "../lib/verification-words";

type VerificationGatedLinkProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "block" | "className" | "icon"
> & {
  workspaceId: string;
  capability: Capability;
  href: string;
  words: VerificationWords;
  children: ReactNode;
};

export function VerificationGatedLink(props: VerificationGatedLinkProps) {
  const { workspaceId, capability, href, words, children, ...look } = props;
  const allowed = useCan(capability, { workspaceId });
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  if (!allowed) {
    const reason = fill(words.noAccess, { workspace });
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
// A D10 link drawn as a button that needs a capability (D10 §7): without it, disabled but focusable, with its reason.

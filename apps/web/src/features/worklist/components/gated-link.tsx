"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import type { Capability } from "@/config/capabilities";
import { useCan, useWorkspace } from "@/lib/session";

import { fillWords } from "../lib/format-figures";
import type { SharedWords } from "../lib/worklist-words";

type GatedLinkProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "block" | "className"
> & {
  workspaceId: string;
  capability: Capability;
  href: string;
  words: SharedWords;
  children: ReactNode;
};

export function GatedLink({
  workspaceId,
  capability,
  href,
  words,
  children,
  ...look
}: GatedLinkProps) {
  const allowed = useCan(capability);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  if (!allowed) {
    const reason = fillWords(words.noAccess, { workspace });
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
// A link that looks like a button and needs a capability (06 §8): without it, disabled but focusable, with its reason.

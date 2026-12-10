"use client";

import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";

import type { MailboxWords } from "../lib/setup-checklist-words";

type WorkspaceMailboxCardProps = {
  words: MailboxWords;
  busy?: boolean;
  children: ReactNode;
};

export function WorkspaceMailboxCard({
  words,
  busy,
  children,
}: WorkspaceMailboxCardProps) {
  const headingId = useId();
  return (
    <Card
      asChild
      padding="screen"
      className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
    >
      <aside aria-labelledby={headingId} aria-busy={busy || undefined}>
        <div className="flex flex-col gap-stack-text">
          <h2 id={headingId} className="text-card-heading">
            {words.title}
          </h2>
          <span className="text-meta text-text-muted">{words.line}</span>
        </div>
        {children}
      </aside>
    </Card>
  );
}
// B5's side card (B5 §4): the workspace's mailbox under its title and line, beside the steps or under them, 368 wide from 1600.

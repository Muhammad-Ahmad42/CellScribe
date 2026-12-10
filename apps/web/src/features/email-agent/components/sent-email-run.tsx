"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { useCan } from "@/lib/session";

import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";

type SentEmailRunProps = {
  row: SentRowView;
  words: SentWords;
  className?: string;
};

export function SentEmailRun({ row, words, className }: SentEmailRunProps) {
  const canOpen = useCan("agent_runs.read");
  const { run, noRun } = words.row;
  if (!canOpen) {
    return (
      <ActionButton
        allowed={false}
        reason={noRun}
        kind="tertiary"
        size="sm"
        className={className}
      >
        {run}
      </ActionButton>
    );
  }
  return (
    <Button asChild kind="tertiary" size="sm" className={className}>
      <Link href={row.runHref} aria-label={row.runName}>
        {run}
      </Link>
    </Button>
  );
}
// "Email run" on a sent reply (F6 §7): a link to F3, or disabled with its reason when the role has no agent_runs.read.

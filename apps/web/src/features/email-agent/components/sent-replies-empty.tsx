"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { SentWords } from "../lib/sent-replies-words";

type SentRepliesEmptyProps = {
  workspaceId: string;
  words: SentWords;
  filtered: boolean;
  onClear: () => void;
};

export function SentRepliesEmpty(props: SentRepliesEmptyProps) {
  const { workspaceId, words, filtered, onClear } = props;
  const { empty } = words;
  const canEmails = useCan("threads.read");
  const open = canEmails ? (
    <Button asChild size="sm">
      <Link href={hrefFor("emailAgent.emails", { workspaceId })}>
        {empty.action}
      </Link>
    </Button>
  ) : (
    <ActionButton allowed={false} reason={empty.noEmails} size="sm">
      {empty.action}
    </ActionButton>
  );
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">
        {filtered ? empty.filteredTitle : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {filtered ? empty.filteredLine : empty.line}
      </span>
      {filtered ? (
        <Button size="sm" onClick={onClear}>
          {words.clear}
        </Button>
      ) : (
        open
      )}
    </div>
  );
}
// F6's two empty states (F6 §8): nothing was sent, with "Open the emails"; or the filters match nothing, with "Clear the filters".

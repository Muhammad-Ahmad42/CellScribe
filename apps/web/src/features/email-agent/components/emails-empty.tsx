"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { EmailsWords } from "../lib/emails-words";

type EmailsEmptyProps = {
  workspaceId: string;
  words: EmailsWords;
  filtered: boolean;
  onClear: () => void;
};

export function EmailsEmpty(props: EmailsEmptyProps) {
  const { workspaceId, words, filtered, onClear } = props;
  const { empty } = words;
  const canSources = useCan("sources.read");
  const sources = canSources ? (
    <Button asChild size="sm">
      <Link href={hrefFor("settings.dataSources", { workspaceId })}>
        {empty.action}
      </Link>
    </Button>
  ) : (
    <ActionButton allowed={false} reason={empty.noSources} size="sm">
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
        sources
      )}
    </div>
  );
}
// F2's two empty states (F2 §8): no email ever arrived, with "Open data sources"; or the filters match nothing, with "Clear the filters".

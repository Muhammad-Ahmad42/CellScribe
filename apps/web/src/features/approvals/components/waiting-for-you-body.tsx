"use client";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillWords } from "@/lib/approvals";
import type { Resource } from "@/lib/store";

import { clockOf } from "../lib/approval-text";
import type { HomeApprovalWords } from "../lib/approval-words";
import type { ApprovalList } from "../store/approvals-store";
import { WaitingForYouRows } from "./waiting-for-you-rows";
import { WaitingForYouRowsSkeleton } from "./waiting-for-you-rows-skeleton";

type WaitingForYouBodyProps = {
  words: HomeApprovalWords;
  list: Resource<ApprovalList>;
  zone: string;
  now: number;
};

export function WaitingForYouBody({
  words,
  list,
  zone,
  now,
}: WaitingForYouBodyProps) {
  const { home } = words;
  if (list.status === "empty") {
    return (
      <div className="flex flex-col gap-1">
        <span className="font-semibold">{home.emptyTitle}</span>
        <span className="text-meta text-text-muted">{home.emptyLine}</span>
      </div>
    );
  }
  if (!list.data) {
    return (
      <div aria-busy="true">
        <VisuallyHidden>{home.loading}</VisuallyHidden>
        <WaitingForYouRowsSkeleton />
      </div>
    );
  }
  const time = clockOf(list.data.checkedAt, zone);
  return (
    <>
      <WaitingForYouRows items={list.data.items} words={words} now={now} />
      {list.error ? (
        <span className="text-meta text-text-muted">
          {fillWords(home.checkedAt, { time })}
        </span>
      ) : null}
    </>
  );
}
// The card's body by state (D1 §8): skeleton rows, the empty lines, or the rows with a stale note when a refresh failed.

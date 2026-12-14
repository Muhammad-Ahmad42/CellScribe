"use client";

import { useId } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import { useTopIssues } from "../hooks/use-list-reads";
import { dayText, fillWords } from "../lib/format-figures";
import type { TopIssuesWords } from "../lib/worklist-words";
import { TopIssuesEmpty } from "./top-issues-empty";
import { TopIssuesList } from "./top-issues-list";
import { TopIssuesSkeleton } from "./top-issues-skeleton";
import { TopIssuesTable } from "./top-issues-table";
import { HeadLink } from "./top-issues-head-link";

export type TopIssuesCardProps = {
  workspaceId: string;
  words: TopIssuesWords;
  className?: string;
};

export function TopIssuesCard({
  workspaceId,
  words,
  className,
}: TopIssuesCardProps) {
  const allowed = useCan("issues.read");
  const { resource, retry } = useTopIssues(workspaceId, allowed);
  const titleId = useId();
  const page = resource.data;
  const { own } = words;
  if (!allowed || resource.error?.kind === "permission") return null;
  const frame = mergeClasses(
    "flex min-w-0 grow-2 basis-split-main flex-col overflow-hidden",
    className,
  );
  if (resource.status === "error") {
    return (
      <PartError
        className={frame}
        title={own.error}
        error={resource.error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!page) return <TopIssuesSkeleton className={frame} />;
  const scope = { workspaceId, words };
  return (
    <Card asChild padding="none" className={frame}>
      <section aria-labelledby={titleId}>
        <div className="flex items-center justify-between gap-2 ps-card-inline pe-4 pt-card-head-start pb-3">
          <h2 id={titleId} className="text-card-heading">
            {page.day === null
              ? own.titleNoRun
              : fillWords(own.title, { day: dayText(page.day) })}
          </h2>
          <HeadLink {...scope} page={page} />
        </div>
        {resource.status === "empty" ? (
          <TopIssuesEmpty {...scope} page={page} />
        ) : (
          <>
            <TopIssuesTable {...scope} rows={page.data} />
            <TopIssuesList {...scope} rows={page.data} />
          </>
        )}
      </section>
    </Card>
  );
}
// D1's Top issues card (D1 §4 to §8; P155): its own read of the day's top five, in the API's order, with its own states.

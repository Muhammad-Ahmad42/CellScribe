"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { CauseRow } from "./cause-row";
import { NoCause } from "./no-cause";

type LikelyCausesCardProps = {
  workspaceId: string;
  issue: Issue;
  words: IssueWords;
  onAccept: (code: string) => void;
  onReject: (code: string) => void;
};

export function LikelyCausesCard(props: LikelyCausesCardProps) {
  const { issue, words, onAccept, onReject } = props;
  const { own } = words;
  const empty = issue.causes.length === 0;
  return (
    <Card
      asChild
      padding="none"
      className="flex flex-col gap-1 px-card-inline pt-card-block pb-card-list-end"
    >
      <section aria-label={own.causes}>
        <CardHead title={own.causes} className="mb-cause-list-head">
          {empty ? null : (
            <span className="text-meta text-text-muted">{own.causesHint}</span>
          )}
        </CardHead>
        {empty ? (
          <NoCause
            workspaceId={props.workspaceId}
            issue={issue}
            words={words}
          />
        ) : (
          issue.causes.map((cause) => (
            <CauseRow
              key={cause.code}
              cause={cause}
              words={words}
              onAccept={() => onAccept(cause.code)}
              onReject={() => onReject(cause.code)}
            />
          ))
        )}
      </section>
    </Card>
  );
}
// D4's Likely causes (D4 §4.1, §8): each cause with its confidence and feedback, or "No likely cause" with what is missing.

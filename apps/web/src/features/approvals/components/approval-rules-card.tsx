"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";

import { useApprovalRules } from "../hooks/use-approval-rules";
import type { ApprovalWords } from "../lib/approval-words";
import { AgentLevelBanner } from "./agent-level-banner";
import { RulesSkeleton } from "./rules-skeleton";

type ApprovalRulesCardProps = { words: ApprovalWords; access: AccessWords };

const SIDE = "min-w-0 grow basis-split-side wide:max-w-list-side-wide";

export function ApprovalRulesCard({ words, access }: ApprovalRulesCardProps) {
  const { resource, retry } = useApprovalRules();
  const headingId = useId();
  const { rules } = words;
  if (resource.status === "error") {
    return (
      <PartError
        title={rules.errorTitle}
        error={resource.error}
        access={access}
        onRetry={retry}
        className={SIDE}
      />
    );
  }
  const data = resource.data;
  return (
    <Card
      asChild
      padding="screen"
      className={`${SIDE} flex flex-col gap-card-tight`}
    >
      <aside aria-labelledby={headingId} aria-busy={data ? undefined : true}>
        <div className="flex flex-col gap-stack-text">
          <h2 id={headingId} className="text-card-heading">
            {rules.title}
          </h2>
          <span className="text-meta text-text-muted">{rules.line}</span>
        </div>
        {data ? (
          <>
            <dl className="flex flex-col">
              {data.rules.map((rule) => (
                <RuleRow
                  described
                  key={rule.subject_type}
                  item={rule.label}
                  approver={rule.approver_label ?? rules.onTheirOwn}
                />
              ))}
            </dl>
            <AgentLevelBanner level={data.autonomy} words={words.level} />
          </>
        ) : (
          <RulesSkeleton words={words.level} />
        )}
      </aside>
    </Card>
  );
}
// E7's side card (E7 §4.3): who approves what, one rule row per row the API returns, and the agent level's banner; it fails alone.

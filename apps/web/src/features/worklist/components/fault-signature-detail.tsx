"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { pluralTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { useSignatureIssues } from "../hooks/use-fault-signatures";
import { titleOf } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureOpenIssues } from "./fault-signature-open-issues";
import { SignatureIssuesList } from "./signature-issues-list";
import { SignatureRuleConditions } from "./signature-rule-conditions";

type FaultSignatureDetailProps = {
  id: string;
  workspaceId: string;
  rule: SignatureRule;
  words: FaultSignatureWords;
  wantIssues: boolean;
  onOpenIssues: () => void;
  onIssuesFocused: () => void;
};

export function FaultSignatureDetail(props: FaultSignatureDetailProps) {
  const { id, workspaceId, rule, words, wantIssues } = props;
  const { own } = words;
  const canIssues = useCan("issues.read");
  const { resource, retry } = useSignatureIssues(
    workspaceId,
    rule.id,
    canIssues,
  );
  const title = titleOf(own, rule);
  const sample = resource.data?.data[0];
  return (
    <div
      id={id}
      role="region"
      aria-label={title}
      className="flex flex-col gap-3 py-3 transition-opacity duration-(--dur-menu) ease-(--ease-enter) motion-reduce:transition-none starting:opacity-0"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-card-compact-inline">
        <h3 className="font-semibold">{title}</h3>
        <Pill tone="neutral">
          {pluralTemplate(own.conditions, rule.kpis.length)}
        </Pill>
        <span className="ms-auto flex flex-wrap items-center gap-2">
          <FaultSignatureOpenIssues
            workspaceId={workspaceId}
            words={words}
            onOpen={props.onOpenIssues}
          />
          {sample ? (
            <Button asChild kind="tertiary" size="sm">
              <Link
                href={hrefFor("worklist.issue", {
                  workspaceId,
                  issueId: sample.id,
                })}
              >
                {own.sampleIssue}
              </Link>
            </Button>
          ) : null}
        </span>
      </div>
      <SignatureRuleConditions
        rule={rule}
        words={words}
        caption={own.kpiColumn}
      />
      {canIssues ? (
        <SignatureIssuesList
          workspaceId={workspaceId}
          resource={resource}
          words={words}
          focusNow={wantIssues}
          onFocused={props.onIssuesFocused}
          onRetry={retry}
        />
      ) : null}
    </div>
  );
}
// A rule's panel (D7 §4.4): its title and conditions count, the conditions table, "Open issues" and a sample issue, and the latest issues.

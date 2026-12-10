import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { SeverityPill } from "@/components/ui/severity-pill";

import { countText, fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { Figure } from "./impact-figure";

const STACK = "flex flex-col gap-stack-text";
const LABEL = "text-label tracking-label text-text-muted";
const LINE = "text-meta text-text-muted";

export function IssueImpactCard({
  issue,
  words,
}: {
  issue: Issue;
  words: IssueWords;
}) {
  const { own, shared } = words;
  const { impact } = issue;
  const attempts = impact.attempts.value;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-label={own.howSerious}>
        <CardHead title={own.howSerious} />
        <div className="grid grid-fit-figure-grid gap-4">
          <div className={STACK}>
            <span className={LABEL}>
              {fillWords(own.failed, { noun: impact.attempt_noun })}
            </span>
            <Figure count={impact.failed} words={words} />
            <span className={`${LINE} tabular-nums`}>
              {attempts === null
                ? impact.attempts.missing_reason
                : fillWords(own.ofAttempts, { count: countText(attempts) })}
            </span>
          </div>
          <div className={STACK}>
            <span className={LABEL}>{own.users}</span>
            <Figure count={impact.users} words={words} />
            <span className={LINE}>{impact.user_note}</span>
          </div>
          <div className={STACK}>
            <span className={LABEL}>{own.severity}</span>
            <span className="flex h-figure-slot items-center">
              <SeverityPill severity={issue.severity} words={shared.severity} />
            </span>
            <span className={LINE}>{issue.severity_reason}</span>
          </div>
        </div>
      </section>
    </Card>
  );
}
// D4's How serious (D4 §4.1; N14): failed attempts of how many and users affected as counts, never the score, and the severity.

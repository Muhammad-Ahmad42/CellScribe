import { Card } from "@/components/ui/card";
import { TextButton } from "@/components/ui/text-button";

import { disclosureOf, reasonOf, titleOf } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureCount } from "./fault-signature-count";
import { FaultSignatureDetail } from "./fault-signature-detail";
import { FaultSignatureOpenIssues } from "./fault-signature-open-issues";

type FaultSignatureCardProps = {
  workspaceId: string;
  rule: SignatureRule;
  words: FaultSignatureWords;
  open: boolean;
  wantIssues: boolean;
  onToggle: () => void;
  onOpenIssues: () => void;
  onIssuesFocused: () => void;
};

export function FaultSignatureCard(props: FaultSignatureCardProps) {
  const { workspaceId, rule, words, open, wantIssues } = props;
  const { own, shared } = words;
  const reason = reasonOf(own, rule);
  const figure = (
    label: string,
    value: number | null,
    forms: typeof own.times,
  ) => (
    <span className="flex flex-col">
      <span className="text-meta text-text-muted">{label}</span>
      <span className="tabular-nums">
        <FaultSignatureCount
          value={value}
          forms={forms}
          dash={shared.dash}
          reason={reason}
        />
      </span>
    </span>
  );
  return (
    <Card asChild padding="compact" className="flex flex-col gap-2">
      <li>
        <TextButton
          tone="title"
          aria-expanded={open}
          aria-controls={`signature-card-${rule.id}`}
          aria-label={disclosureOf(own, rule)}
          onClick={props.onToggle}
        >
          {titleOf(own, rule)}
        </TextButton>
        <span className="flex gap-6">
          {figure(own.today, rule.fired_cells_today, own.cells)}
          {figure(own.ninety, rule.fired_90d, own.times)}
        </span>
        <FaultSignatureOpenIssues
          workspaceId={workspaceId}
          words={words}
          onOpen={props.onOpenIssues}
        />
        {open ? (
          <FaultSignatureDetail
            id={`signature-card-${rule.id}`}
            workspaceId={workspaceId}
            rule={rule}
            words={words}
            wantIssues={wantIssues}
            onOpenIssues={props.onOpenIssues}
            onIssuesFocused={props.onIssuesFocused}
          />
        ) : null}
      </li>
    </Card>
  );
}
// A rule as a card on a phone (D7 §10): name and family, today's and 90-day counts as two figures, and "Open issues".

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { IssueWords } from "../lib/issue-words";
import type { IssueEvidence } from "../lib/worklist-types";
import { Column } from "./evidence-column";

type EvidenceCardProps = {
  evidence: readonly IssueEvidence[];
  words: IssueWords;
  onSource: (factId: string) => void;
};

export function EvidenceCard(props: EvidenceCardProps) {
  const { own } = props.words;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-label={own.evidence}>
        <CardHead title={own.evidence}>
          <span className="text-meta text-text-muted">{own.evidenceHint}</span>
        </CardHead>
        <div className="grid grid-fit-evidence-grid gap-x-evidence gap-y-2">
          <Column side="for" {...props} />
          <Column side="against" {...props} />
        </div>
      </section>
    </Card>
  );
}
// D4's evidence (D4 §4.1): for and against the leading cause in two columns, each line ending in the SourceLinks that open its rows.

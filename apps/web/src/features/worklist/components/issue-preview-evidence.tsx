import { Icon } from "@/components/ui/icon";
import { minusGlyph, plusGlyph } from "@/components/ui/icons";

import { fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { Issue } from "../lib/worklist-types";

type IssuePreviewEvidenceProps = { issue: Issue; words: IssuePreviewWords };

export function IssuePreviewEvidence(props: IssuePreviewEvidenceProps) {
  const { issue, words } = props;
  const { own } = words;
  if (issue.not_enough_data) {
    return (
      <p className="text-meta text-text-muted">
        {fillWords(own.notEnoughLine, { cell: issue.cell.name })}
      </p>
    );
  }
  const forLine = issue.evidence.find((line) => line.side === "for");
  const against = issue.evidence.find((line) => line.side === "against");
  return (
    <ul className="flex flex-col gap-2 text-secondary">
      {forLine ? (
        <li className="flex items-start gap-inline-mark">
          <Icon glyph={plusGlyph} className="shrink-0 text-success" />
          <span>
            <strong className="font-semibold">{own.forLead}</strong>{" "}
            {forLine.text}
          </span>
        </li>
      ) : null}
      <li className="flex items-start gap-inline-mark">
        <Icon glyph={minusGlyph} className="shrink-0 text-text-muted" />
        <span>
          <strong className="font-semibold">{own.againstLead}</strong>{" "}
          {against?.text ?? own.againstNone}
        </span>
      </li>
    </ul>
  );
}
// O16's evidence (O16 §4, §8): the first For and Against lines with their marks, "none found" with no Against, hidden without a cause.

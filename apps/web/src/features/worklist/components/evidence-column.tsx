import { EvidenceRow } from "@/components/ui/evidence-row";
import { Icon } from "@/components/ui/icon";
import { minusGlyph, plusGlyph } from "@/components/ui/icons";
import { SourceLink } from "@/components/ui/source-link";

import { countText, fillWords, joinDot } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { IssueEvidence } from "../lib/worklist-types";

type EvidenceCardProps = {
  evidence: readonly IssueEvidence[];
  words: IssueWords;
  onSource: (factId: string) => void;
};

function rowsOf(
  source: IssueEvidence["sources"][number],
  own: IssueWords["own"],
) {
  return source.row_count === 1
    ? fillWords(own.rowWord, { row: countText(source.first_row) })
    : fillWords(own.rowsWord, { count: countText(source.row_count) });
}

export function Column({
  side,
  evidence,
  words,
  onSource,
}: EvidenceCardProps & { side: "for" | "against" }) {
  const { own } = words;
  const lines = evidence.filter((line) => line.side === side);
  if (!lines.length) return null;
  return (
    <div className="flex flex-col">
      <h3
        className={`mb-1 flex items-center gap-stack-tight text-label font-medium ${side === "for" ? "text-success" : "text-text-muted"}`}
      >
        <Icon glyph={side === "for" ? plusGlyph : minusGlyph} />
        {side === "for" ? own.for : own.against}
      </h3>
      <div>
        {lines.map((line) => (
          <EvidenceRow
            key={line.text}
            plain
            stance={side}
            stanceLabel={side === "for" ? own.for : own.against}
            text={line.text}
            sources={line.sources.map((source) => {
              const rows = rowsOf(source, own);
              return (
                <SourceLink
                  className="font-sans font-medium"
                  key={source.fact_id}
                  aria-haspopup="dialog"
                  aria-label={fillWords(own.sourceName, {
                    file: source.file,
                    rows,
                  })}
                  onClick={() => onSource(source.fact_id)}
                >
                  {joinDot(source.file, rows)}
                </SourceLink>
              );
            })}
          />
        ))}
      </div>
    </div>
  );
}
// One column of evidence (D4 §4.1): For or Against with its icon, then each line and the SourceLinks that open its rows.

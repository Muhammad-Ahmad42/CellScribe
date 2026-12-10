import { fillTemplate } from "@/lib/format";

import type { ComplianceWords } from "../lib/compliance-words";
import type { CoverNote } from "../schemas/compliance-pack-schema";

type ComplianceNoteFactsProps = { note: CoverNote; words: ComplianceWords };

export function ComplianceNoteFacts({ note, words }: ComplianceNoteFactsProps) {
  const { note: w } = words;
  const used = note.data_used.join(" · ") || w.nothing;
  const unchecked = note.not_checked.join(" · ") || w.nothing;
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3 text-secondary">
      <p className="font-medium tabular-nums">
        {fillTemplate(w.check, {
          matched: note.number_check.matched,
          total: note.number_check.total,
        })}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-text-muted">{w.dataUsed}</dt>
        <dd>{used}</dd>
        <dt className="text-text-muted">{w.notChecked}</dt>
        <dd>{unchecked}</dd>
      </dl>
    </div>
  );
}
// The cover note's checks (G3 §4): "Number check 5 of 5" as text, then "Data used" and "Not checked" as a description list.

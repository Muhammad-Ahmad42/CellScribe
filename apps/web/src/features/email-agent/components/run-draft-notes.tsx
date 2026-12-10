import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { RunWords } from "../lib/run-words";
import type { AgentRunDraft } from "../schemas/agent-run-schema";

type RunDraftNotesProps = { draft: AgentRunDraft; words: RunWords["draft"] };

export function RunDraftNotes({ draft, words }: RunDraftNotesProps) {
  const {
    data_used: used,
    not_checked: unchecked,
    not_enough_data: gaps,
  } = draft;
  if (!used && !unchecked.length && !gaps.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-2 text-secondary">
        {used ? (
          <>
            <dt className="text-text-muted">{words.dataUsed}</dt>
            <dd className="m-0 wrap-anywhere">{used}</dd>
          </>
        ) : null}
        {unchecked.length ? (
          <>
            <dt className="text-text-muted">{words.notChecked}</dt>
            <dd className="m-0 wrap-anywhere">{unchecked.join(" ")}</dd>
          </>
        ) : null}
      </dl>
      {gaps.length ? (
        <div className="flex flex-col items-start gap-2">
          <Pill tone="outline" icon={statusUnknownGlyph}>
            {words.notEnough}
          </Pill>
          {gaps.map((gap) => (
            <span key={gap} className="text-meta text-text-muted">
              {gap}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
// What the draft drew on and could not check (F3 §8): "Data used", "Not checked", and the "Not enough data" pill with its claims.

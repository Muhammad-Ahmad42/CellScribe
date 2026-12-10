import { ActionButton } from "@/components/ui/action-button";
import { Confidence } from "@/components/ui/confidence";
import { circleCheckGlyph, circleXGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { IssueCause } from "../lib/worklist-types";
import { withheldReason } from "../lib/withheld-reason";

type CauseRowProps = {
  cause: IssueCause;
  words: IssueWords;
  onAccept: () => void;
  onReject: () => void;
};

export function CauseRow({ cause, words, onAccept, onReject }: CauseRowProps) {
  const { own } = words;
  const title = `${cause.family} · ${cause.name}`;
  const allowed = (action: "accept" | "reject") =>
    cause.allowed_actions.includes(action);
  const reason = (action: string) =>
    withheldReason(cause.withheld_actions, action, own);
  const verdict = cause.label?.by_you ? cause.label.verdict : null;
  const rejected = verdict === "rejected" || verdict === "not_sure";
  const values = {
    word: cause.confidence_word.toLocaleLowerCase(),
    pct: cause.confidence_pct,
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border py-cause-row">
      <span className="flex min-w-cause-name-min flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-meta text-text-muted">{cause.line}</span>
      </span>
      <Confidence wide value={cause.confidence_pct}>
        <span aria-hidden="true" className="tabular-nums">
          {fillWords(words.shared.confidence, {
            word: cause.confidence_word,
            pct: cause.confidence_pct,
          })}
        </span>
        <span className="sr-only">{fillWords(own.confidenceName, values)}</span>
      </Confidence>
      <span className="flex items-center gap-1">
        {verdict === "accepted" ? (
          <Pill tone="success" icon={circleCheckGlyph}>
            {own.acceptedByYou}
          </Pill>
        ) : (
          <ActionButton
            size="sm"
            allowed={allowed("accept")}
            reason={reason("accept")}
            aria-label={fillWords(own.acceptName, { cause: title })}
            onClick={onAccept}
          >
            {own.accept}
          </ActionButton>
        )}
        {rejected ? (
          <Pill tone="neutral" icon={circleXGlyph}>
            {own.rejectedByYou}
          </Pill>
        ) : (
          <ActionButton
            kind="danger-quiet"
            size="sm"
            allowed={allowed("reject")}
            reason={reason("reject")}
            aria-label={fillWords(own.rejectName, { cause: title })}
            onClick={onReject}
          >
            {own.reject}
          </ActionButton>
        )}
      </span>
    </div>
  );
}
// One likely cause (D4 §4.1, §7): its name and line, the wide meter, Accept, and Reject, which opens O8's reason form.

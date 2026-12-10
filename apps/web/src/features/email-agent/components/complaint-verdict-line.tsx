import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintListItem } from "../schemas/complaint-schema";
import { ComplaintVerdictPill } from "./complaint-verdict-pill";

type ComplaintVerdictLineProps = {
  item: ComplaintListItem;
  words: ComplaintWords;
};

export function ComplaintVerdictLine({
  item,
  words,
}: ComplaintVerdictLineProps) {
  const { verdict, step } = item;
  return (
    <div className="flex shrink grow-0 basis-approval-why flex-col gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
      <span className="text-label tracking-label text-text-muted">
        {words.card.verdict}
      </span>
      {verdict ? (
        <span className="self-start">
          <ComplaintVerdictPill verdict={verdict} words={words} />
        </span>
      ) : (
        <span>{step ? words.steps[step] : words.dash}</span>
      )}
    </div>
  );
}
// A card's verdict block (F8 §4.1): the label over the verdict's words, or the step the check is on while it has no verdict.

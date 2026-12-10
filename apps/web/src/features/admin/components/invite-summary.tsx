import { summaryText } from "../lib/invite-text";
import type { InviteWords } from "../lib/invite-words";

type InviteSummaryProps = {
  words: InviteWords;
  people: number;
  invitations: number;
};

export function InviteSummary({
  words,
  people,
  invitations,
}: InviteSummaryProps) {
  return (
    <div className="flex flex-col gap-1 text-meta text-text-muted">
      <span>{summaryText(words, people, invitations)}</span>
      <span>{words.help}</span>
    </div>
  );
}
// O12's count line and help line (O12 §4); the count line is not live, since the primary's label carries the count.

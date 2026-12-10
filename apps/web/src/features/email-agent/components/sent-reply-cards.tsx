import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import { SentReplyCard } from "./sent-reply-card";

type SentReplyCardsProps = { rows: readonly SentRowView[]; words: SentWords };

export function SentReplyCards({ rows, words }: SentReplyCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <SentReplyCard row={row} words={words} />
        </li>
      ))}
    </ul>
  );
}
// F6's rows as cards on a phone (F6 §10), one list item each; the table hides at the same width.

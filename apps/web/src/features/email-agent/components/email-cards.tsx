import type { EmailRowView } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import { EmailCard } from "./email-card";

type EmailCardsProps = {
  rows: readonly EmailRowView[];
  words: EmailsWords;
  canOpen: boolean;
};

export function EmailCards({ rows, words, canOpen }: EmailCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <EmailCard row={row} words={words} canOpen={canOpen} />
        </li>
      ))}
    </ul>
  );
}
// F2's rows as cards on a phone (F2 §10), one list item each; the table hides at the same width.

import type { SitesRowView } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesCard } from "./sites-card";

type SitesCardsProps = {
  workspaceId: string;
  rows: readonly SitesRowView[];
  words: SitesWords;
  correctReason: string | undefined;
  onCorrect: (cellId: number) => void;
};

export function SitesCards({ rows, ...rest }: SitesCardsProps) {
  return (
    <ul
      aria-label={rest.words.table.caption}
      className="m-0 flex list-none flex-col gap-2 p-4 tablet:hidden"
    >
      {rows.map((row) => (
        <li key={row.id}>
          <SitesCard row={row} {...rest} />
        </li>
      ))}
    </ul>
  );
}
// J9's rows as cards under 768 (J9 §10), one list item each; the table hides at the same width.

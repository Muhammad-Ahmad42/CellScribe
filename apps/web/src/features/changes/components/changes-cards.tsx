import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesRowCard } from "./changes-row-card";

type ChangesCardsProps = {
  workspaceId: string;
  rows: readonly ChangeRow[];
  zone: string;
  words: ChangesWords;
};

export function ChangesCards({
  workspaceId,
  rows,
  zone,
  words,
}: ChangesCardsProps) {
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 px-4 pb-4 tablet:hidden"
    >
      {rows.map((row) => (
        <li key={row.id} data-change-card={row.id}>
          <ChangesRowCard {...{ workspaceId, row, zone, words }} />
        </li>
      ))}
    </ul>
  );
}
// D9's changes as cards on a phone (D9 §10); the table hides at the same width.

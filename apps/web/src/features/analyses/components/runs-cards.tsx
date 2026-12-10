import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { RunCard } from "./run-card";

type RunsCardsProps = { rows: readonly RowView[]; words: RunsWords };

export function RunsCards({ rows, words }: RunsCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <RunCard row={row} words={words} />
        </li>
      ))}
    </ul>
  );
}
// E1's rows as cards on a phone (E1 §10), one list item each; the table hides at the same width.

import { Card } from "@/components/ui/card";

import type { WorkspaceRowView } from "../lib/workspace-row-view";
import { LoadStatePill } from "./load-state-pill";
import type { WorkspaceRowsProps } from "./workspace-table";
import { WorkspaceNameCell } from "./workspace-name-cell";
import { WorkspaceRowActions } from "./workspace-row-actions";

const lineOf = (row: WorkspaceRowView) =>
  [row.operator, row.region, row.people].join(" · ");

export function WorkspaceCards(props: WorkspaceRowsProps) {
  const { rows, words, busyId, onAssign } = props;
  return (
    <ul
      aria-label={props.caption}
      className="flex flex-col gap-2 p-4 tablet:hidden"
    >
      {rows.map((row) => (
        <li key={row.id} data-workspace={row.id}>
          <Card
            tone="flat"
            nested
            className="flex flex-col gap-3 px-card-compact-inline py-3"
          >
            <WorkspaceNameCell row={row} words={words} line={lineOf(row)} />
            <span className="flex">
              <LoadStatePill load={row.load} dash={words.dash} inline />
            </span>
            <WorkspaceRowActions
              row={row}
              busy={busyId === row.id}
              locked={busyId !== null}
              onAssign={onAssign}
            />
          </Card>
        </li>
      ))}
    </ul>
  );
}
// I1's rows as cards on a phone (I1 §10): the name and Pills, the Mist line, the load or its reason, the actions at full width.

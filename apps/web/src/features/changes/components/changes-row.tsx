import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import { doneText, windowDays, windowTo } from "../lib/changes-text";
import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesCellsCell } from "./changes-cells-cell";
import { ChangesSummary } from "./changes-summary";
import { ChangesVerdictPill } from "./changes-verdict-pill";

type ChangesRowProps = {
  workspaceId: string;
  row: ChangeRow;
  zone: string;
  words: ChangesWords;
};

const MIST = "block text-meta text-text-muted";

export function ChangesRow({ workspaceId, row, zone, words }: ChangesRowProps) {
  const done = doneText(row, zone, words);
  const to = windowTo(row, zone, words);
  return (
    <TableRow data-change-row={row.id}>
      <TableCell className="min-w-kpi-grid py-2 ps-card-inline whitespace-normal">
        <ChangesSummary workspaceId={workspaceId} row={row} words={words} />
      </TableCell>
      <TableCell>
        <ChangesCellsCell row={row} words={words} />
      </TableCell>
      <TableCell className="tabular-nums">
        {done ?? words.when.dash}
        {done ? null : <span className={MIST}>{words.when.notDone}</span>}
      </TableCell>
      <TableCell className="tabular-nums">
        {windowDays(row, words)}
        {to ? <span className={MIST}>{to}</span> : null}
      </TableCell>
      <TableCell className="pe-card-inline">
        <ChangesVerdictPill row={row} zone={zone} words={words} />
      </TableCell>
    </TableRow>
  );
}
// One change in D9's table (D9 §4, §6): the summary and its origin, the cells, when it was done, the window, and the verdict.

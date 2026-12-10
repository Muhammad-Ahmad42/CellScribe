import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { figure, signedFigure } from "../lib/session-figures";
import type { SessionWords } from "../lib/session-words";
import type { SessionValidation } from "../schemas/field-session-schema";
import { SessionValue } from "./session-value";

type SessionValidationTableProps = {
  rows: SessionValidation["points"];
  words: SessionWords;
};

const shown = (text: string | null, reason: string) => ({ text, reason });

export function SessionValidationTable({
  rows,
  words,
}: SessionValidationTableProps) {
  const { columns } = words.validation;
  const dash = words.dash;
  const head = (
    <>
      <TableHeadCell>{columns.point}</TableHeadCell>
      <TableHeadCell>{columns.test}</TableHeadCell>
      <TableHeadCell numeric>{columns.before}</TableHeadCell>
      <TableHeadCell numeric>{columns.after}</TableHeadCell>
      <TableHeadCell numeric>{columns.change}</TableHeadCell>
    </>
  );
  const reason = words.reasons.didNotFinish;
  return (
    <Table
      framed={false}
      density="compact"
      caption={words.validation.caption}
      head={head}
    >
      {rows.map((row) => (
        <TableRow key={`${row.point}-${row.test}`}>
          <TableCell header>{row.point}</TableCell>
          <TableCell>{words.results.tests[row.test]}</TableCell>
          <TableCell numeric>
            <SessionValue
              dash={dash}
              shown={shown(
                row.before === null ? null : figure(row.before, row.unit),
                reason,
              )}
            />
          </TableCell>
          <TableCell numeric>
            <SessionValue
              dash={dash}
              shown={shown(
                row.after === null ? null : figure(row.after, row.unit),
                reason,
              )}
            />
          </TableCell>
          <TableCell numeric>
            <SessionValue
              dash={dash}
              shown={shown(
                row.difference === null
                  ? null
                  : signedFigure(row.difference, row.unit),
                reason,
              )}
            />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// The compact before-and-after table of K14's validation card (K14 §8): this session's points, each test with its change.

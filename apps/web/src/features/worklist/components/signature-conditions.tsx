import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { checkGlyph, xGlyph } from "@/components/ui/icons";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { figureText, fillWords, joinDot } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { FaultSignature } from "../lib/worklist-types";

type SignatureConditionsProps = {
  conditions: FaultSignature["conditions"];
  dayLabel: string;
  labelledBy: string;
  words: IssueWords;
};

export function SignatureConditions({
  conditions,
  dayLabel,
  labelledBy,
  words,
}: SignatureConditionsProps) {
  const { own, shared } = words;
  const on = fillWords(own.onDay, { day: dayLabel });
  const value = (item: FaultSignature["conditions"][number]) =>
    item.value === null ? shared.dash : figureText(item.value, item.unit);
  const answer = (met: boolean) => (met ? own.yes : own.no);
  const head = (
    <>
      <TableHeadCell>{own.kpiColumn}</TableHeadCell>
      <TableHeadCell>{own.condition}</TableHeadCell>
      <TableHeadCell numeric className="tabular-nums">
        {on}
      </TableHeadCell>
      <TableHeadCell>{own.met}</TableHeadCell>
    </>
  );
  return (
    <>
      <Table
        framed={false}
        density="compact"
        minWidth="signature-table"
        aria-labelledby={labelledBy}
        head={head}
        className="max-tablet:hidden"
      >
        {conditions.map((item) => (
          <TableRow key={item.kpi_name}>
            <TableCell>{item.kpi_name}</TableCell>
            <TableCell className="whitespace-normal text-text-muted">
              {item.condition}
            </TableCell>
            <TableCell numeric>{value(item)}</TableCell>
            <TableCell>
              <span className="inline-flex items-center gap-1 text-secondary">
                <Icon glyph={item.met ? checkGlyph : xGlyph} />
                {answer(item.met)}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </Table>
      <ul className="flex flex-col gap-2 tablet:hidden">
        {conditions.map((item) => (
          <li key={item.kpi_name}>
            <Card
              tone="flat"
              className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
            >
              <span className="flex justify-between gap-2">
                <span className="font-semibold">{item.kpi_name}</span>
                <span className="text-secondary">
                  {fillWords(own.metLine, { answer: answer(item.met) })}
                </span>
              </span>
              <span className="text-text-muted">{item.condition}</span>
              <span className="text-secondary tabular-nums">
                {joinDot(on, value(item))}
              </span>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
// The signature's conditions (D4 §4.1, §10): a compact table that scrolls in its frame, or cards on phones.

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { DeploymentWords } from "../lib/deployment-words";
import type { VersionRow } from "../lib/deployment-view";
import { DeploymentStatusPill } from "./deployment-status-pill";

type VersionsTableProps = {
  rows: readonly VersionRow[];
  words: DeploymentWords["versions"];
};

export function VersionsTable({ rows, words }: VersionsTableProps) {
  const head = (
    <>
      <TableHeadCell>{words.version}</TableHeadCell>
      <TableHeadCell>{words.released}</TableHeadCell>
      <TableHeadCell>{words.status}</TableHeadCell>
    </>
  );
  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-border max-tablet:hidden">
      <Table head={head} caption={words.caption} framed={false} scroll={false}>
        {rows.map((row) => (
          <TableRow key={row.version}>
            <TableCell className="tabular-nums">{row.version}</TableCell>
            <TableCell className="tabular-nums">
              {row.released ?? (
                <span className="text-text-muted">{words.notGiven}</span>
              )}
            </TableCell>
            <TableCell>
              <DeploymentStatusPill installed={row.installed} words={words} />
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}
// J17's versions table (J17 §4): Version, Released and Status, the installed version first; hidden on a phone, where cards stand in.

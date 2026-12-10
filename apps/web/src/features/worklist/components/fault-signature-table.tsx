import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { FaultSignatureView } from "../hooks/use-fault-signature-view";
import type { SignaturePage } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { directionOf, type SignatureColumn } from "../lib/signature-sort";
import { FaultSignatureRow } from "./fault-signature-row";

type FaultSignatureTableProps = {
  workspaceId: string;
  page: SignaturePage;
  view: FaultSignatureView;
  words: FaultSignatureWords;
  busy: boolean;
};

export function FaultSignatureTable(props: FaultSignatureTableProps) {
  const { workspaceId, page, view, words, busy } = props;
  const { own } = words;
  const sorted = (column: SignatureColumn) => ({
    sort: directionOf(view.sort, column),
    onSort: () => view.sortBy(column),
  });
  const head = (
    <>
      <TableHeadCell className="ps-card-compact-inline" {...sorted("name")}>
        {own.rule}
      </TableHeadCell>
      <TableHeadCell className="max-laptop:hidden">{own.kpis}</TableHeadCell>
      <TableHeadCell numeric {...sorted("fired_cells_today")}>
        {own.today}
      </TableHeadCell>
      <TableHeadCell
        numeric
        className="max-desktop:hidden"
        {...sorted("fired_90d")}
      >
        {own.ninety}
      </TableHeadCell>
      <TableHeadCell
        className="max-desktop:hidden"
        {...sorted("last_fired_day")}
      >
        {own.lastFired}
      </TableHeadCell>
      <TableHeadCell className="pe-card-compact-inline">
        <span className="sr-only">{own.openIssues}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      head={head}
      caption={own.tableLabel}
      aria-busy={busy}
      className="max-tablet:hidden"
    >
      {page.data.map((rule) => (
        <FaultSignatureRow
          key={rule.id}
          workspaceId={workspaceId}
          rule={rule}
          words={words}
          open={view.openId === rule.id}
          wantIssues={view.wantIssues}
          onToggle={() => view.toggle(rule.id)}
          onOpenIssues={() => view.openIssues(rule.id)}
          onIssuesFocused={view.issuesFocused}
        />
      ))}
    </Table>
  );
}
// D7's rules table (D7 §4.3): its caption, sortable headers, and a row with its disclosure for each rule.

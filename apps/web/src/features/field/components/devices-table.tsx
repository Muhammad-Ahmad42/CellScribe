import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesRow } from "./devices-row";

type DevicesTableProps = {
  rows: readonly DeviceView[];
  words: DevicesWords;
  onRevoke: (view: DeviceView) => void;
};

export function DevicesTable({ rows, words, onRevoke }: DevicesTableProps) {
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.device}</TableHeadCell>
      <TableHeadCell>{columns.owner}</TableHeadCell>
      <TableHeadCell>{columns.lastSeen}</TableHeadCell>
      <TableHeadCell className="max-desktop:hidden">
        {columns.state}
      </TableHeadCell>
      <TableHeadCell>
        <span className="sr-only">{columns.actions}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((view) => (
        <DevicesRow key={view.id} {...{ view, words, onRevoke }} />
      ))}
    </Table>
  );
}
// J16's table (J16 §4): Device, Owner, Last seen, State and the action, State folding under Last seen below 1280.

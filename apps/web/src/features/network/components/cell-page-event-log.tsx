import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { instantText } from "../lib/cell-page-figures";
import type { CellEvent } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageEventWhat } from "./cell-page-event-what";

type CellPageEventLogProps = {
  workspaceId: string;
  caption: string;
  events: CellEvent[];
  zone: string;
  words: CellPageWords["changes"];
};

export function CellPageEventLog(props: CellPageEventLogProps) {
  const { workspaceId, caption, events, zone, words } = props;
  const columns = [words.time, words.what, words.kind, words.source];
  return (
    <>
      <div className="max-tablet:hidden">
        <Table
          framed={false}
          stickyHead
          density="compact"
          caption={caption}
          head={columns.map((column) => (
            <TableHeadCell key={column}>{column}</TableHeadCell>
          ))}
        >
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell header className="tabular-nums">
                {instantText(event.at, zone, words.dayTime)}
              </TableCell>
              <TableCell>
                <CellPageEventWhat {...{ workspaceId, event, zone, words }} />
              </TableCell>
              <TableCell>{words.kinds[event.kind]}</TableCell>
              <TableCell className="text-text-muted">{event.source}</TableCell>
            </TableRow>
          ))}
        </Table>
      </div>
      <ul className="flex flex-col divide-y divide-border tablet:hidden">
        {events.map((event) => (
          <li
            key={event.id}
            className="flex flex-col gap-1 px-card-inline py-3"
          >
            <span className="text-meta text-text-muted tabular-nums">
              {[
                instantText(event.at, zone, words.dayTime),
                words.kinds[event.kind],
              ].join(" · ")}
            </span>
            <CellPageEventWhat {...{ workspaceId, event, zone, words }} />
          </li>
        ))}
      </ul>
    </>
  );
}
// D5's log (D5 §4, §10): compact 32-high rows of time, what, kind and source, or on phones "{time} · {kind}" over what changed.

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { PlaceRow } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import { SessionPickButton } from "./session-pick-button";
import { SessionValue } from "./session-value";

export type SessionPlacesTableProps = {
  rows: readonly PlaceRow[];
  route: boolean;
  words: SessionWords;
  selectedId: string | null;
  onPick: (id: string) => void;
};

export function SessionPlacesTable(props: SessionPlacesTableProps) {
  const { rows, route, words, selectedId, onPick } = props;
  const { columns } = words.places;
  const head = (
    <>
      {route ? null : <TableHeadCell>{columns.point}</TableHeadCell>}
      <TableHeadCell>{columns.time}</TableHeadCell>
      <TableHeadCell>{columns.place}</TableHeadCell>
      {route ? null : <TableHeadCell>{columns.accuracy}</TableHeadCell>}
      <TableHeadCell>{columns.serving}</TableHeadCell>
      <TableHeadCell numeric>{columns.rsrp}</TableHeadCell>
      <TableHeadCell numeric>{columns.rsrq}</TableHeadCell>
      <TableHeadCell numeric>{columns.sinr}</TableHeadCell>
    </>
  );
  const dash = words.dash;
  return (
    <Table
      framed={false}
      density="compact"
      caption={route ? words.places.captionRoute : words.places.caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <TableRow
          key={row.id}
          selected={route ? undefined : row.id === selectedId}
          data-place-row={row.id}
        >
          {route || row.number === null ? null : (
            <TableCell header className="ps-card-inline">
              <SessionPickButton
                label={fillTemplate(words.places.point, { n: row.number })}
                onPick={() => onPick(row.id)}
              />
            </TableCell>
          )}
          <TableCell
            className={route ? "ps-card-inline tabular-nums" : "tabular-nums"}
          >
            {row.time}
          </TableCell>
          <TableCell>
            <SessionValue shown={row.place} dash={dash} />
          </TableCell>
          {route ? null : (
            <TableCell>
              <SessionValue shown={row.accuracy} dash={dash} />
            </TableCell>
          )}
          <TableCell>
            <SessionValue shown={row.serving} dash={dash} />
          </TableCell>
          {(["rsrp", "rsrq", "sinr"] as const).map((key) => (
            <TableCell key={key} numeric>
              <SessionValue shown={row[key]} dash={dash} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </Table>
  );
}
// K14's table view of the places (K14 §8): a point per row, or a route's readings, each value with its unit or a dash and its reason.

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import { limitLines } from "../lib/roles-text";
import type { RolesWords } from "../lib/roles-words";
import type { PermissionGroup, RoleSummary } from "../schemas/roles-schema";
import { AccessCell } from "./access-cell";

type PermissionGroupRowsProps = {
  words: RolesWords;
  roles: readonly RoleSummary[];
  group: PermissionGroup;
};

export function PermissionGroupRows({
  words,
  roles,
  group,
}: PermissionGroupRowsProps) {
  return (
    <>
      <tr>
        <th
          scope="rowgroup"
          colSpan={roles.length + 1}
          className="border-b border-border bg-table-head px-3 py-table-head text-start text-label font-medium text-text-muted"
        >
          {group.label}
        </th>
      </tr>
      {group.rows.map((row) => (
        <TableRow key={row.capability}>
          <TableCell header className="whitespace-normal">
            <span className="block font-medium text-text">{row.label}</span>
            {limitLines(words, roles, row).map((line) => (
              <span key={line} className="block text-secondary text-text-muted">
                {line}
              </span>
            ))}
          </TableCell>
          {row.cells.map((cell, index) => (
            <AccessCell
              key={roles[index]?.key ?? index}
              words={words}
              cell={cell}
            />
          ))}
        </TableRow>
      ))}
    </>
  );
}
// One group of J4's table (J4 §4, §12): a full-width group row as the row group's header, then a row per permission with its limit lines.

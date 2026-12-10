import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { RolesWords } from "../lib/roles-words";
import type { RoleTable } from "../schemas/roles-schema";
import { PermissionGroupRows } from "./permission-group-rows";

type PermissionTableProps = { words: RolesWords; table: RoleTable };

export function PermissionTable({ words, table }: PermissionTableProps) {
  const { roles } = table;
  const head = (
    <>
      <TableHeadCell className="w-1/4">{words.permission}</TableHeadCell>
      {roles.map((role) => (
        <TableHeadCell key={role.key} className="text-center whitespace-normal">
          {role.label}
        </TableHeadCell>
      ))}
    </>
  );
  return (
    <Card
      padding="none"
      className="flex min-w-0 flex-col overflow-hidden max-tablet:hidden"
    >
      <Table
        head={head}
        caption={words.caption}
        aria-label={words.caption}
        framed={false}
        stickyHead
        minWidth="approval-table"
        scroller="inner"
        className="[&_td]:px-1 [&_th+th]:px-1"
      >
        {table.groups.map((group) => (
          <PermissionGroupRows
            key={group.label}
            words={words}
            roles={roles}
            group={group}
          />
        ))}
      </Table>
    </Card>
  );
}
// J4's permission table (J4 §4): Permission, then one column per role in the API's order, in a card frame that scrolls sideways.

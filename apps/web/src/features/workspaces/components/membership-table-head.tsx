import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";

type MembershipTableHeadProps = { words: WorkspaceAccessWords["table"] };

export function MembershipTableHead({ words }: MembershipTableHeadProps) {
  return (
    <>
      <TableHeadCell className={`w-1/3 ${FIRST}`}>{words.person}</TableHeadCell>
      <TableHeadCell className="w-1/6">{words.workspace}</TableHeadCell>
      <TableHeadCell className="w-1/5">{words.role}</TableHeadCell>
      <TableHeadCell className="w-3/25">{words.since}</TableHeadCell>
      <TableHeadCell className={`w-1/5 ${LAST}`}>
        <VisuallyHidden>{words.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
}
// I2's column headers (I2 §4): Person, Workspace, Role, Since, and the hidden Actions header.

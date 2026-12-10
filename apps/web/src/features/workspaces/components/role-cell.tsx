"use client";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type {
  Membership,
  RoleOption,
} from "../schemas/workspace-access-schema";
import { RoleEditor } from "./role-editor";

export type RoleCellProps = {
  words: WorkspaceAccessWords["table"];
  row: Membership;
  editing: boolean;
  roles: readonly RoleOption[];
  busy: boolean;
  onSave: (role: string) => void;
  onCancel: () => void;
};

export function RoleCell(props: RoleCellProps) {
  if (props.editing) return <RoleEditor {...props} />;
  return <span className="wrap-anywhere">{props.row.role.label}</span>;
}
// I2's Role cell (I2 §4): the role as the API names it, never compared, or the editor while the row is in edit mode.

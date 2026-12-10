import type {
  Membership,
  MembershipOptions,
  RoleOption,
} from "../schemas/workspace-access-schema";

export type RowBusy = { id: string; kind: "changing" | "removing" } | null;

export type RowView = {
  row: Membership;
  own: boolean;
  editing: boolean;
  roles: readonly RoleOption[];
  busy: "changing" | "removing" | null;
  locked: boolean;
};

export type RowEvents = {
  onEdit: (row: Membership) => void;
  onCancel: () => void;
  onSave: (row: Membership, role: string) => void;
  onRemove: (row: Membership, trigger: HTMLElement) => void;
};

type ViewInput = {
  items: readonly Membership[];
  options: MembershipOptions | null;
  userId: string | null;
  editing: string | null;
  busy: RowBusy;
};

export function rowViews(input: ViewInput): RowView[] {
  const { items, options, userId, editing, busy } = input;
  return items.map((row) => ({
    row,
    own: row.user.id === userId,
    editing: editing === row.id,
    roles:
      options?.workspaces.find(({ id }) => id === row.workspace.id)
        ?.role_options ?? [],
    busy: busy?.id === row.id ? busy.kind : null,
    locked: busy !== null && busy.id !== row.id,
  }));
}
// What each I2 row shows (I2 §4, §7): one's own mark, edit mode, the workspace's roles, and whether a write holds it or another row.

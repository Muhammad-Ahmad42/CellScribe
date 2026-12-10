"use client";

import { Card } from "@/components/ui/card";
import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import type { MembershipRowProps } from "./membership-row";
import { RoleCell } from "./role-cell";
import { RowActions } from "./row-actions";

export function MembershipCard(props: MembershipRowProps) {
  const { words, row, own, editing, roles, busy, locked, zone } = props;
  const line = fillTemplate(words.phoneLine, {
    role: row.role.label,
    workspace: row.workspace.name,
    date: formatInstantDayWithYear(row.started_at, zone),
  });
  return (
    <Card asChild padding="compact" className="flex flex-col gap-2">
      <li data-access-row={row.id} aria-label={row.user.display_name}>
        <span
          tabIndex={-1}
          data-access-control="name"
          className="rounded-sm font-semibold wrap-anywhere outline-none focus-visible:focus-ring"
        >
          {row.user.display_name}
          {own ? (
            <span className="font-normal text-text-muted">{words.you}</span>
          ) : null}
        </span>
        <span className="text-secondary wrap-anywhere text-text-muted">
          {row.user.email}
        </span>
        <span className="text-secondary text-text-muted tabular-nums">
          {line}
        </span>
        {editing ? (
          <RoleCell
            {...{ words, row, editing, roles }}
            busy={busy === "changing"}
            onSave={(role) => props.onSave(row, role)}
            onCancel={props.onCancel}
          />
        ) : (
          <RowActions
            {...{ words, row, busy, locked }}
            onChange={() => props.onEdit(row)}
            onRemove={(trigger) => props.onRemove(row, trigger)}
          />
        )}
      </li>
    </Card>
  );
}
// One membership on a phone (I2 §10): name and " · you", the email, "{role} in {workspace} · since {date}", then the actions at full width.

"use client";

import Link from "next/link";
import type { MouseEvent } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";

import { openWorkspace } from "../lib/full-load";
import type { WorkspaceRowView } from "../lib/workspace-row-view";

type WorkspaceRowActionsProps = {
  row: WorkspaceRowView;
  busy: boolean;
  locked: boolean;
  onAssign: (row: WorkspaceRowView) => void;
};

const SMALL = { kind: "tertiary", size: "sm" } as const;

function fullLoad(event: MouseEvent<HTMLAnchorElement>, row: WorkspaceRowView) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openWorkspace(row.id, row.open.href);
}

export function WorkspaceRowActions(props: WorkspaceRowActionsProps) {
  const { row, busy, locked, onAssign } = props;
  const { open, access, assign } = row;
  return (
    <span className="flex flex-wrap items-center justify-end gap-2 max-tablet:flex-col max-tablet:items-stretch">
      <ActionButton
        {...SMALL}
        asChild
        allowed={open.allowed && !locked}
        reason={locked ? undefined : open.reason}
        aria-label={open.name}
        data-open-for={row.id}
      >
        <a href={open.href} onClick={(event) => fullLoad(event, row)}>
          {open.label}
          <Icon glyph={chevronRightGlyph} />
        </a>
      </ActionButton>
      <ActionButton
        {...SMALL}
        asChild
        allowed={access.allowed && !locked}
        reason={locked ? undefined : access.reason}
        aria-label={access.name}
      >
        <Link href={access.href}>{access.label}</Link>
      </ActionButton>
      {assign ? (
        <ActionButton
          kind="secondary"
          size="sm"
          className="max-tablet:order-first"
          allowed={assign.allowed && (busy || !locked)}
          reason={assign.reason}
          loading={busy}
          aria-label={assign.name}
          onClick={() => (busy ? undefined : onAssign(row))}
        >
          {assign.label}
        </ActionButton>
      ) : null}
    </span>
  );
}
// I1's row actions (I1 §4, §7): "Open settings" by a full load, "Manage access" to I2, and "Add me as its admin" with its busy form.

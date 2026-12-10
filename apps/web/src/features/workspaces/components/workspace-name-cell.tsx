"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import type { WorkspaceRowView } from "../lib/workspace-row-view";

type WorkspaceNameCellProps = {
  row: WorkspaceRowView;
  words: OrganisationWorkspacesWords;
  line?: string;
};

export function WorkspaceNameCell({
  row,
  words,
  line,
}: WorkspaceNameCellProps) {
  const { text, tip } = useCutText();
  return (
    <span className="flex min-w-0 flex-col">
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        <Tooltip content={row.name} describes={false} {...tip}>
          <span
            ref={text}
            tabIndex={0}
            className="min-w-0 truncate rounded-sm font-medium focus-visible:focus-ring max-tablet:font-semibold"
          >
            {row.name}
          </span>
        </Tooltip>
        {row.notMember ? <Pill size="sm">{words.notMember}</Pill> : null}
        {row.noAdmin ? (
          <Pill size="sm" tone="warning" icon={triangleAlertGlyph}>
            {words.noAdmin}
          </Pill>
        ) : null}
      </span>
      <span className="text-meta text-text-muted">{line ?? row.operator}</span>
    </span>
  );
}
// I1's workspace cell (I1 §4): the name, cut with a Tooltip, its "Not a member" and "No workspace admin" Pills, the operator line.

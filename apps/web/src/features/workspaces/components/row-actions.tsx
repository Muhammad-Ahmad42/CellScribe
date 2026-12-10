"use client";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type {
  Membership,
  MembershipAction,
} from "../schemas/workspace-access-schema";

type RowActionsProps = {
  words: WorkspaceAccessWords["table"];
  row: Membership;
  busy: "changing" | "removing" | null;
  locked: boolean;
  onChange: () => void;
  onRemove: (trigger: HTMLElement) => void;
};

function reasonFor(row: Membership, action: MembershipAction) {
  return row.withheld_actions.find((each) => each.action === action)?.reason;
}

export function RowActions(props: RowActionsProps) {
  const { words, row, busy, locked, onChange, onRemove } = props;
  const named = { name: row.user.display_name, workspace: row.workspace.name };
  const full = "max-tablet:w-full";
  return (
    <div className="flex flex-wrap items-center justify-end gap-1 max-tablet:flex-col max-tablet:items-stretch">
      <ActionButton
        kind="tertiary"
        size="sm"
        className={full}
        data-access-control="change"
        aria-label={fillTemplate(words.changeFor, named)}
        allowed={row.allowed_actions.includes("change_role") && !locked}
        reason={reasonFor(row, "change_role")}
        onClick={onChange}
      >
        {words.change}
      </ActionButton>
      <ActionButton
        kind="danger-quiet"
        size="sm"
        className={full}
        aria-label={fillTemplate(words.removeFor, named)}
        allowed={row.allowed_actions.includes("end") && !locked}
        reason={reasonFor(row, "end")}
        loading={busy === "removing"}
        onClick={(event) => onRemove(event.currentTarget)}
      >
        {words.remove}
      </ActionButton>
    </div>
  );
}
// A row's actions (I2 §4, §7): "Change role" and "Remove access", named for the person, each withheld with the API's reason.

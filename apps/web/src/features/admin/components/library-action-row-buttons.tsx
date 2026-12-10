"use client";

import { ActionButton } from "@/components/ui/action-button";
import { pencilGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { editId, retireId } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import type { LibraryAction } from "../schemas/library-action-schema";

type LibraryActionRowButtonsProps = {
  action: LibraryAction;
  words: ActionLibraryWords["row"];
  busy: boolean;
  onEdit: () => void;
  onRetire: () => void;
};

function reasonOf(action: LibraryAction, name: "edit" | "retire") {
  return action.withheld_actions.find((each) => each.action === name)?.reason;
}

export function LibraryActionRowButtons(props: LibraryActionRowButtonsProps) {
  const { action, words, busy, onEdit, onRetire } = props;
  const { title } = action;
  return (
    <div className="ms-auto flex gap-2 max-tablet:w-full">
      <ActionButton
        id={editId(action.id)}
        size="sm"
        icon={pencilGlyph}
        className="max-tablet:flex-1"
        aria-label={fillTemplate(words.editName, { title })}
        allowed={action.allowed_actions.includes("edit")}
        reason={reasonOf(action, "edit")}
        onClick={onEdit}
      >
        {words.edit}
      </ActionButton>
      <ActionButton
        id={retireId(action.id)}
        kind="danger-quiet"
        size="sm"
        className="max-tablet:flex-1"
        aria-label={fillTemplate(words.retireName, { title })}
        loading={busy}
        allowed={action.allowed_actions.includes("retire")}
        reason={reasonOf(action, "retire")}
        onClick={onRetire}
      >
        {words.retire}
      </ActionButton>
    </div>
  );
}
// A J13 row's buttons (J13 §4.1, §7): Edit and Retire, each named with the title, disabled with its reason when withheld.

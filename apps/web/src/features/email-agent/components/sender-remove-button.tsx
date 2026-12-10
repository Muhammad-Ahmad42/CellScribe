"use client";

import { ActionButton } from "@/components/ui/action-button";

import { REMOVE_MARK } from "../lib/sender-focus";
import type { SenderRowView } from "../lib/sender-row-view";

type SenderRemoveButtonProps = {
  row: SenderRowView;
  label: string;
  allowed: boolean;
  reason?: string;
  block?: boolean;
  onRemove: (row: SenderRowView) => void;
};

export function SenderRemoveButton(props: SenderRemoveButtonProps) {
  const { row, label, allowed, reason, block } = props;
  return (
    <ActionButton
      kind="tertiary"
      size="sm"
      block={block}
      aria-label={row.removeName}
      {...{ [REMOVE_MARK]: row.entry.id }}
      allowed={allowed}
      reason={reason}
      onClick={() => props.onRemove(row)}
    >
      {label}
    </ActionButton>
  );
}
// One allowlist row's Remove (J10 §7, §12): named "Remove {pattern} from the allowlist", marked so focus can find the next one.

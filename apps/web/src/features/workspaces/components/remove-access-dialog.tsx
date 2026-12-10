"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { Membership } from "../schemas/workspace-access-schema";

export type RemoveAccessDialogProps = {
  words: WorkspaceAccessWords["remove"];
  row: Membership;
  own: boolean;
  zone: string;
  onConfirm: () => void;
  onClose: () => void;
};

function phoneLine(
  words: WorkspaceAccessWords["remove"],
  device: Membership["devices"][number],
  zone: string,
) {
  const { model, last_synced_at: synced } = device;
  if (!synced) return fillTemplate(words.neverSynced, { model });
  const date = formatInstantDayWithYear(synced, zone);
  return fillTemplate(words.synced, {
    model,
    date,
    time: formatClock(synced, zone),
  });
}

export function RemoveAccessDialog(props: RemoveAccessDialogProps) {
  const { words, row, own, zone, onConfirm, onClose } = props;
  const named = { name: row.user.display_name, workspace: row.workspace.name };
  const { devices } = row;
  const body = (
    <span className="flex flex-col gap-2">
      <span>{fillTemplate(own ? words.bodyOwn : words.body, named)}</span>
      {devices.length ? (
        <>
          <span>{pluralTemplate(words.phones, devices.length)}</span>
          <span role="list" className="flex flex-col gap-1">
            {devices.map((device, index) => (
              <span role="listitem" key={`${device.model}-${String(index)}`}>
                {phoneLine(words, device, zone)}
              </span>
            ))}
          </span>
        </>
      ) : null}
    </span>
  );
  return (
    <ConfirmDialog
      open
      title={fillTemplate(words.title, named)}
      body={body}
      keepLabel={words.keep}
      confirmLabel={words.confirm}
      onConfirm={onConfirm}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    />
  );
}
// O13 over I2's "Remove access" (I2 §9), short form: who loses what, one's own access said plainly, and the phones the removal revokes.

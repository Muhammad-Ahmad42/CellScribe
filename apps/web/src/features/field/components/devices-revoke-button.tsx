"use client";

import { ActionButton } from "@/components/ui/action-button";

import type { DeviceView } from "../lib/devices-view";

type DevicesRevokeButtonProps = {
  view: DeviceView;
  label: string;
  onRevoke: () => void;
};

export function DevicesRevokeButton({
  view,
  label,
  onRevoke,
}: DevicesRevokeButtonProps) {
  return (
    <ActionButton
      kind="danger-quiet"
      size="sm"
      allowed={view.canRevoke}
      reason={view.reason}
      aria-label={view.revokeName}
      data-devices-revoke={view.id}
      onClick={onRevoke}
    >
      {label}
    </ActionButton>
  );
}
// "Revoke" on a row (J16 §7): named for the owner and the model, aria-disabled and focusable with the API's reason without the right.

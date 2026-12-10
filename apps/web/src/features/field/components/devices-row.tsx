"use client";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesLastSeen } from "./devices-last-seen";
import { DevicesRevokeButton } from "./devices-revoke-button";
import { DevicesStatePill } from "./devices-state-pill";

export type DevicesRowProps = {
  view: DeviceView;
  words: DevicesWords;
  onRevoke: (view: DeviceView) => void;
};

export function DevicesRow({ view, words, onRevoke }: DevicesRowProps) {
  const pill = (
    <DevicesStatePill silent={view.silent} active={words.state.active} />
  );
  return (
    <TableRow data-devices-row={view.id}>
      <TableCell className="py-3 ps-card-inline whitespace-normal">
        <span className="block font-medium wrap-anywhere">{view.model}</span>
        <span className="block text-secondary text-text-muted tabular-nums">
          {view.system}
        </span>
      </TableCell>
      <TableCell className="wrap-anywhere whitespace-normal">
        {view.owner}
      </TableCell>
      <TableCell className="whitespace-normal">
        <DevicesLastSeen value={view.lastSeen} words={words.lastSeen} />
        <span className="mt-1 block desktop:hidden">{pill}</span>
      </TableCell>
      <TableCell className="max-desktop:hidden">{pill}</TableCell>
      <TableCell className="pe-3 text-end">
        <DevicesRevokeButton
          view={view}
          label={words.row.revoke}
          onRevoke={() => onRevoke(view)}
        />
      </TableCell>
    </TableRow>
  );
}
// One device in J16's table (J16 §4): model with OS and version, owner, last seen, state and Revoke; State folds under Last seen.

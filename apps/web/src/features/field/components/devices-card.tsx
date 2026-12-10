"use client";

import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesLastSeen } from "./devices-last-seen";
import { DevicesRevokeButton } from "./devices-revoke-button";
import { DevicesStatePill } from "./devices-state-pill";

type DevicesCardProps = {
  view: DeviceView;
  words: DevicesWords;
  onRevoke: (view: DeviceView) => void;
};

export function DevicesCard({ view, words, onRevoke }: DevicesCardProps) {
  return (
    <Card
      tone="flat"
      nested
      data-devices-row={view.id}
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="font-semibold wrap-anywhere">{view.model}</span>
      <span className="text-secondary text-text-muted tabular-nums">
        {view.system}
      </span>
      <span className="text-secondary wrap-anywhere">
        {fillTemplate(words.row.owner, { name: view.owner })}
      </span>
      <span className="text-secondary">
        <DevicesLastSeen value={view.lastSeen} words={words.lastSeen} />
      </span>
      <span>
        <DevicesStatePill silent={view.silent} active={words.state.active} />
      </span>
      <DevicesRevokeButton
        view={view}
        label={words.row.revoke}
        onRevoke={() => onRevoke(view)}
      />
    </Card>
  );
}
// One device on a phone (J16 §10): model with OS and version, the owner, last seen, the pill and Revoke.

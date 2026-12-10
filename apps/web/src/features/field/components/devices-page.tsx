"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { useZoneClock } from "@/lib/reads";
import { useWorkspace } from "@/lib/session";

import { useDevices } from "../hooks/use-devices";
import { useDevicesIssueForm } from "../hooks/use-devices-issue-form";
import { useDevicesWrites } from "../hooks/use-devices-writes";
import { focusIssue } from "../lib/devices-focus";
import { deviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesFailure } from "./devices-failure";
import { DevicesHeader } from "./devices-header";
import { DevicesIssuePanel } from "./devices-issue-panel";
import { DevicesPanel } from "./devices-panel";
import { DevicesParts } from "./devices-parts";
import { DevicesSilentBanner } from "./devices-silent-banner";

export type DevicesPageProps = {
  workspaceId: string;
  words: DevicesWords;
  access: AccessWords;
};

export function DevicesPage({ workspaceId, words, access }: DevicesPageProps) {
  const read = useDevices(workspaceId);
  const clock = useZoneClock(workspaceId);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const [open, setOpen] = useState(false);
  const writes = useDevicesWrites({ store: read.store, workspaceId, words });
  const issue = useDevicesIssueForm({
    problem: words.panel.problem,
    issue: writes.issue,
    onIssued: () => setOpen(false),
  });
  const { resource } = read;
  const list = resource.data;
  if (showsInPlace(resource.error) && !list) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <DevicesFailure
        {...failure}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  const allowed = list?.allowed_actions.includes("issue_code") ?? false;
  const reason = list?.withheld_actions[0]?.reason;
  const cancel = () => {
    issue.form.reset();
    setOpen(false);
    focusIssue();
  };
  const revoking = writes.revoking
    ? deviceView(writes.revoking, clock, words)
    : null;
  return (
    <>
      <DevicesHeader
        {...{ words, workspace, allowed, reason }}
        zone={clock.zone}
        onIssue={() => setOpen(true)}
      />
      {open && allowed ? (
        <DevicesIssuePanel
          {...{ workspaceId, access, issue }}
          words={words.panel}
          onClose={cancel}
        />
      ) : null}
      {list && list.silent_count > 0 ? (
        <DevicesSilentBanner words={words.banner} count={list.silent_count} />
      ) : null}
      <DevicesPanel
        {...{ words, access, clock, read, allowed, reason }}
        onIssue={() => setOpen(true)}
        onRevoke={(view) => writes.askRevoke(view.device)}
      />
      <DevicesParts {...{ words, clock, writes, revoking }} />
    </>
  );
}
// J16 Devices (J16 §4): the header, the code panel, the silent-devices banner and the table, with the code dialog and O13 as parts.

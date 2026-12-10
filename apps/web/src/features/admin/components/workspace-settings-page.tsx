"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { now } from "@/lib/clock";
import { fillTemplate, zoneOffset } from "@/lib/format";

import { useWorkspaceSettings } from "../hooks/use-workspace-settings";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import { WorkspaceSettingsForm } from "./workspace-settings-form";
import { WorkspaceSettingsSkeleton } from "./workspace-settings-skeleton";

export type WorkspaceSettingsPageProps = {
  workspaceId: string;
  words: WorkspaceSettingsWords;
  access: AccessWords;
};

export function WorkspaceSettingsPage({
  workspaceId,
  words,
  access,
}: WorkspaceSettingsPageProps) {
  const reads = useWorkspaceSettings(workspaceId);
  const { resource, retry } = reads.settings;
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  if (resource.status === "error") {
    return (
      <div className="flex flex-col gap-page-region">
        <PageHeader title={words.title} />
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      </div>
    );
  }
  const settings = resource.data;
  if (!settings) return <WorkspaceSettingsSkeleton words={words} />;
  const zone = settings.time_zone;
  const offset = zoneOffset(zone, now());
  const line = fillTemplate(words.line, {
    workspace: settings.name,
    zone,
    offset,
  });
  return (
    <div className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={line} />
      <WorkspaceSettingsForm
        {...{ workspaceId, settings, reads, words, access }}
      />
    </div>
  );
}
// J6 Workspace settings (J6 §4, §8): the header with the zone, then the form; its skeleton, its error with Retry, or A8 in place.

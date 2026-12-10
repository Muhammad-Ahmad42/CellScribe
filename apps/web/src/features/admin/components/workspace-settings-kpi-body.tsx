"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Table } from "@/components/ui/table";
import type { ReadView } from "@/lib/reads";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { KpiSettingPage } from "../schemas/workspace-settings-schema";
import { WorkspaceSettingsKpiEmpty } from "./workspace-settings-kpi-empty";
import { WorkspaceSettingsKpiHead } from "./workspace-settings-kpi-head";
import { WorkspaceSettingsKpiRow } from "./workspace-settings-kpi-row";
import { WorkspaceSettingsKpiSkeleton } from "./workspace-settings-kpi-skeleton";

export type WorkspaceSettingsKpiBodyProps = {
  api: WorkspaceSettingsForm;
  read: ReadView<KpiSettingPage>;
  workspaceId: string;
  readOnly: boolean;
  words: WorkspaceSettingsWords;
  access: AccessWords;
};

export function WorkspaceSettingsKpiBody(props: WorkspaceSettingsKpiBodyProps) {
  const { api, read, workspaceId, readOnly, words, access } = props;
  const { resource } = read;
  if (resource.status === "error") {
    return (
      <PartError
        nested
        className="rounded-none border-0"
        title={words.kpis.error}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  if (resource.status === "empty") {
    return (
      <WorkspaceSettingsKpiEmpty workspaceId={workspaceId} words={words.kpis} />
    );
  }
  if (!resource.data) return <WorkspaceSettingsKpiSkeleton />;
  return (
    <Table
      framed={false}
      stickyHead
      caption={words.kpis.title}
      head={<WorkspaceSettingsKpiHead words={words.kpis} />}
    >
      {api.rows.map((row, index) => (
        <WorkspaceSettingsKpiRow
          key={row.slot}
          {...{ api, row, index, readOnly, words }}
        />
      ))}
    </Table>
  );
}
// The body of J6's KPI frame (J6 §8): the rows, their skeleton, the empty state, or the part's error with Retry while the cards still work.

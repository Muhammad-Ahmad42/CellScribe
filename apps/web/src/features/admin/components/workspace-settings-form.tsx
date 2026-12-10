"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { fillTemplate, formatEither } from "@/lib/format";

import type { WorkspaceSettingsReads } from "../hooks/use-workspace-settings";
import { useWorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import { useWorkspaceSettingsSave } from "../hooks/use-workspace-settings-save";
import { settingsAccessOf } from "../lib/workspace-settings-access";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { WorkspaceSettings } from "../schemas/workspace-settings-schema";
import { WorkspaceSettingsBanner } from "./workspace-settings-banner";
import { WorkspaceSettingsDetailsCard } from "./workspace-settings-details-card";
import { WorkspaceSettingsFooter } from "./workspace-settings-footer";
import { WorkspaceSettingsHealthCard } from "./workspace-settings-health-card";
import { WorkspaceSettingsKpiTable } from "./workspace-settings-kpi-table";

type WorkspaceSettingsFormProps = {
  workspaceId: string;
  settings: WorkspaceSettings;
  reads: WorkspaceSettingsReads;
  words: WorkspaceSettingsWords;
  access: AccessWords;
};

export function WorkspaceSettingsForm(props: WorkspaceSettingsFormProps) {
  const { workspaceId, settings, reads, words, access } = props;
  const page = reads.kpis.resource.data;
  const api = useWorkspaceSettingsForm(settings, page?.data ?? null);
  const save = useWorkspaceSettingsSave({ workspaceId, reads, api, words });
  const can = settingsAccessOf(settings, page);
  const locked = save.busy || save.banner?.banner === "forbidden";
  const roles = formatEither(can.roles.map((role) => `${role}s`));
  return (
    <form
      noValidate
      className="flex flex-col gap-page-region"
      onSubmit={(event) => void save.submit(event)}
    >
      {can.viewOnly ? (
        <ViewOnlyBanner lead={words.viewOnlyLead}>
          {fillTemplate(words.viewOnly, { roles })}
        </ViewOnlyBanner>
      ) : null}
      <WorkspaceSettingsBanner banner={save.banner} words={words} />
      <WorkspaceSettingsDetailsCard
        {...{ api, workspaceId, locked, words }}
        access={can}
      />
      <WorkspaceSettingsHealthCard
        api={api}
        readOnly={locked || !can.limits}
        words={words}
      />
      <WorkspaceSettingsKpiTable
        {...{ api, workspaceId, words, access }}
        read={reads.kpis}
        readOnly={locked || !can.kpis}
      />
      {can.viewOnly ? null : (
        <WorkspaceSettingsFooter
          words={words}
          busy={save.busy}
          dirty={api.dirty}
        />
      )}
    </form>
  );
}
// J6's form (J6 §4, §7): the view-only and save banners, the two cards, the KPI thresholds and Save, each field as the API allows it.

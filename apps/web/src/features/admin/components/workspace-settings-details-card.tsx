"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsAccess } from "../lib/workspace-settings-access";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import { WorkspaceSettingsTextField } from "./workspace-settings-text-field";
import { WorkspaceSettingsZoneField } from "./workspace-settings-zone-field";

type WorkspaceSettingsDetailsCardProps = {
  api: WorkspaceSettingsForm;
  workspaceId: string;
  access: WorkspaceSettingsAccess;
  locked: boolean;
  words: WorkspaceSettingsWords;
};

export function WorkspaceSettingsDetailsCard(
  props: WorkspaceSettingsDetailsCardProps,
) {
  const { api, workspaceId, access, locked, words } = props;
  const text = words.details;
  const titleId = useId();
  const fixed = locked || !access.details;
  const shared = { api, problems: words.problems, readOnly: fixed };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-labelledby={titleId}>
        <CardHead title={<span id={titleId}>{text.title}</span>} />
        <WorkspaceSettingsTextField
          {...shared}
          path="name"
          label={text.name}
          help={text.nameHelp}
        />
        <WorkspaceSettingsTextField
          {...shared}
          path="operator_name"
          label={text.operator}
          help={text.operatorHelp}
        />
        <WorkspaceSettingsTextField
          {...shared}
          path="region"
          label={text.region}
          help={text.regionHelp}
        />
        <WorkspaceSettingsZoneField
          api={api}
          editable={access.zone}
          readOnly={locked}
          reason={access.zoneReason}
          words={words}
        />
        <Field label={text.id} help={text.idHelp}>
          {(control) => (
            <Input
              {...control}
              value={workspaceId}
              readOnly
              className="font-mono"
            />
          )}
        </Field>
      </section>
    </Card>
  );
}
// J6's Workspace card (J6 §4, §8): name, operator, region, the time zone and the full Workspace ID, each read only when it may not change.

"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import { WorkspaceSettingsTextField } from "./workspace-settings-text-field";

type WorkspaceSettingsHealthCardProps = {
  api: WorkspaceSettingsForm;
  readOnly: boolean;
  words: WorkspaceSettingsWords;
};

export function WorkspaceSettingsHealthCard({
  api,
  readOnly,
  words,
}: WorkspaceSettingsHealthCardProps) {
  const text = words.health;
  const titleId = useId();
  const shared = { api, problems: words.problems, readOnly, numeric: true };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-labelledby={titleId}>
        <CardHead title={<span id={titleId}>{text.title}</span>} />
        <WorkspaceSettingsTextField
          {...shared}
          path="data_health_threshold"
          label={text.threshold}
          help={text.thresholdHelp}
        />
        <WorkspaceSettingsTextField
          {...shared}
          path="stale_after_hours"
          label={text.stale}
          help={text.staleHelp}
        />
      </section>
    </Card>
  );
}
// J6's Data health card (J6 §4, §8): the threshold, 0 to 100, and the stale limit in hours, 24 to 72, as numeric fields.

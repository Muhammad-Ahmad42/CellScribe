"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import {
  WorkspaceSettingsKpiBody,
  type WorkspaceSettingsKpiBodyProps,
} from "./workspace-settings-kpi-body";

export function WorkspaceSettingsKpiTable(
  props: WorkspaceSettingsKpiBodyProps,
) {
  const titleId = useId();
  const text = props.words.kpis;
  return (
    <Card asChild padding="none" className="overflow-hidden">
      <section aria-labelledby={titleId}>
        <div className="flex flex-col gap-1 border-b border-border px-card-inline py-4">
          <h2 id={titleId} className="text-card-heading">
            {text.title}
          </h2>
          <p className="text-meta text-text-muted">{text.hint}</p>
        </div>
        <WorkspaceSettingsKpiBody {...props} />
      </section>
    </Card>
  );
}
// J6's KPI thresholds (J6 §4): E6's table frame, a section named by its toolbar's title and hint, holding the rows or their state.

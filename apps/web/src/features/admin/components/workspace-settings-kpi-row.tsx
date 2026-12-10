"use client";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { KpiSetting } from "../schemas/workspace-settings-schema";
import { WorkspaceSettingsKpiLimit } from "./workspace-settings-kpi-limit";

type WorkspaceSettingsKpiRowProps = {
  api: WorkspaceSettingsForm;
  row: KpiSetting;
  index: number;
  readOnly: boolean;
  words: WorkspaceSettingsWords;
};

export function WorkspaceSettingsKpiRow(props: WorkspaceSettingsKpiRowProps) {
  const { row, words } = props;
  const text = words.kpis;
  const higher = row.better === "higher";
  const better = higher ? text.higherIsBetter : text.lowerIsBetter;
  return (
    <TableRow className="max-tablet:grid max-tablet:grid-cols-2 max-tablet:gap-x-3 max-tablet:border-b max-tablet:border-border max-tablet:px-4 max-tablet:py-3">
      <TableCell
        header
        className="max-tablet:col-span-2 max-tablet:block max-tablet:h-auto max-tablet:border-b-0 max-tablet:px-0"
      >
        <span className="block font-medium text-text">{row.name}</span>
        <span className="block text-meta text-text-muted">{row.code}</span>
        <span className="block text-meta text-text-muted tablet:hidden">
          {fillTemplate(text.unitLine, { unit: row.unit, better })}
        </span>
      </TableCell>
      <TableCell className="max-tablet:hidden">{row.unit}</TableCell>
      <TableCell className="max-tablet:hidden">
        {higher ? text.higher : text.lower}
      </TableCell>
      <WorkspaceSettingsKpiLimit {...props} limit="target" />
      <WorkspaceSettingsKpiLimit {...props} limit="alarm_at" />
    </TableRow>
  );
}
// One KPI row of J6's table (J6 §4, §10): name and code, unit, which way is better, then Target and Alarm level; a card on phones.

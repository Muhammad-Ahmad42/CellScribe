"use client";

import { Input } from "@/components/ui/input";
import { TableCell } from "@/components/ui/table-cell";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { KpiSetting } from "../schemas/workspace-settings-schema";
import { problemText } from "./workspace-settings-text-field";

type WorkspaceSettingsKpiLimitProps = {
  api: WorkspaceSettingsForm;
  row: KpiSetting;
  index: number;
  readOnly: boolean;
  words: WorkspaceSettingsWords;
  limit: "target" | "alarm_at";
};

export function WorkspaceSettingsKpiLimit(
  props: WorkspaceSettingsKpiLimitProps,
) {
  const { api, row, index, readOnly, words, limit } = props;
  const text = words.kpis;
  const target = limit === "target";
  const name = fillTemplate(target ? text.targetFor : text.alarmFor, {
    kpi: row.name,
    unit: row.unit,
  });
  const message = api.form.formState.errors.kpis?.[index]?.[limit]?.message;
  const error = problemText(message, words.problems);
  const errorId = `kpi-${row.slot}-${limit}-error`;
  return (
    <TableCell className="align-top max-tablet:block max-tablet:h-auto max-tablet:border-b-0 max-tablet:px-0 max-tablet:py-2 tablet:py-1">
      <label className="flex flex-col gap-field">
        <span className="text-label text-text-muted tablet:sr-only">
          {target ? text.target : text.alarm}
        </span>
        <Input
          {...api.form.register(`kpis.${index}.${limit}`)}
          aria-label={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={text.noLimit}
          inputMode="decimal"
          readOnly={readOnly}
          className="tabular-nums"
        />
      </label>
      {error ? (
        <span
          id={errorId}
          className="mt-1 block text-meta whitespace-normal text-critical"
        >
          {error}
        </span>
      ) : null}
    </TableCell>
  );
}
// A KPI limit in J6's table (J6 §6, §12): its Input named for the row and unit, empty for no limit, with its message under it.

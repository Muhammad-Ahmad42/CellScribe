"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { fillTemplate } from "@/lib/format";

import type { useRuleForm } from "../hooks/use-rule-form";
import type { ScheduleChoices } from "../hooks/use-schedule-choices";
import type { SchedulesWords } from "../lib/schedules-words";
import { SchedulesSendField } from "./schedules-send-field";

type AlertRuleFormProps = {
  api: ReturnType<typeof useRuleForm>;
  choices: ScheduleChoices;
  words: SchedulesWords;
  busy: boolean;
  unit: string | null;
  onOpenLists: () => void;
};

const noteOf = (status: string, failed: string, none: string | null) =>
  status === "error" ? failed : status === "empty" ? none : null;

export function AlertRuleForm(props: AlertRuleFormProps) {
  const { api, choices, words, busy, unit } = props;
  const { values, set } = api;
  const { form } = words;
  const errors = api.form.formState.errors;
  const groups = choices.groups.resource;
  const kpis = choices.kpis.resource;
  const groupNote = noteOf(
    groups.status,
    form.groupsFailed,
    words.shared.covers.noGroups,
  );
  const kpiNote = noteOf(kpis.status, form.kpisFailed, null);
  const limit = unit ? fillTemplate(form.limit, { unit }) : form.limitNoUnit;
  return (
    <>
      <Field
        data-field="groupId"
        label={form.group}
        help={groupNote ?? undefined}
        error={errors.groupId?.message}
      >
        {(control) => (
          <Select
            {...control}
            below
            disabled={groups.status !== "ready"}
            placeholder={form.chooseGroup}
            options={(groups.data?.data ?? []).map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
            value={values.groupId || undefined}
            onValueChange={(id) => !busy && set("groupId", id)}
          />
        )}
      </Field>
      <Field
        data-field="slot"
        label={form.kpi}
        help={kpiNote ?? undefined}
        error={errors.slot?.message}
      >
        {(control) => (
          <Select
            {...control}
            below
            placeholder={form.chooseKpi}
            options={(kpis.data?.data ?? []).map((kpi) => ({
              value: String(kpi.slot),
              label: fillTemplate(form.kpiOption, {
                name: kpi.name,
                unit: kpi.unit,
              }),
            }))}
            value={values.slot || undefined}
            onValueChange={(slot) => !busy && set("slot", slot)}
          />
        )}
      </Field>
      <div className="flex flex-col gap-1">
        <span className="text-label text-text">{form.direction}</span>
        <SegmentedControl
          aria-label={form.direction}
          value={values.operator}
          onChange={(next) =>
            !busy && set("operator", next === "above" ? "above" : "below")
          }
          options={[
            { value: "below", label: form.below },
            { value: "above", label: form.above },
          ]}
        />
      </div>
      <Field
        data-field="threshold"
        label={limit}
        help={form.limitHelp}
        error={errors.threshold?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="number"
            inputMode="decimal"
            step="0.01"
            min={0}
            value={values.threshold}
            readOnly={busy}
            onChange={(event) => set("threshold", event.target.value)}
          />
        )}
      </Field>
      <SchedulesSendField
        value={values.listId}
        error={errors.listId?.message}
        busy={busy}
        lists={choices.lists}
        canOpenLists={choices.canLists}
        words={words}
        onChange={(id) => set("listId", id)}
        onOpenLists={props.onOpenLists}
      />
    </>
  );
}
// J12's alert rule fields (J12 §4): group, KPI with its unit, "Alert when it" as segments, the limit in that unit, and the list.

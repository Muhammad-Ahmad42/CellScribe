"use client";

import type { FieldErrors } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { zoneOffset } from "@/lib/format";

import type { ScheduleChoices } from "../hooks/use-schedule-choices";
import type { useScheduleForm } from "../hooks/use-schedule-form";
import type { SchedulesWords } from "../lib/schedules-words";
import {
  defaultValues,
  type NewReportValues,
} from "../schemas/new-report-schema";
import { FormatsFields } from "./formats-fields";
import { KpiFields } from "./kpi-fields";
import type { FieldsProps } from "./new-report-fields";
import { ScheduleOptionFields } from "./schedule-option-fields";
import { SchedulesCoversFields } from "./schedules-covers-fields";
import { SchedulesSendField } from "./schedules-send-field";
import { SchedulesWaitFields } from "./schedules-wait-fields";

type ScheduleFormProps = {
  api: ReturnType<typeof useScheduleForm>;
  choices: ScheduleChoices;
  words: SchedulesWords;
  zone: string;
  now: number;
  busy: boolean;
  onOpenLists: () => void;
};

export function ScheduleForm(props: ScheduleFormProps) {
  const { api, choices, words, busy } = props;
  const { values, set } = api;
  const errors = api.form.formState.errors;
  const message = (field: keyof typeof errors) => errors[field]?.message;
  const shared: FieldsProps = {
    values: { ...defaultValues(""), ...values, scheduled: true },
    errors: errors as unknown as FieldErrors<NewReportValues>,
    busy,
    words: words.shared,
    set: (field, value) => set(field as never, value as never),
  };
  const zone = `${props.zone} · ${zoneOffset(props.zone, props.now)}`;
  return (
    <>
      <Field data-field="name" label={words.form.name} error={message("name")}>
        {(control) => (
          <Input
            {...control}
            value={values.name}
            placeholder={api.fallbackName}
            maxLength={80}
            readOnly={busy}
            onChange={(event) => set("name", event.target.value)}
          />
        )}
      </Field>
      <ScheduleOptionFields {...shared} zone={zone} />
      <SchedulesCoversFields
        covers={values.covers}
        groupIds={values.groupIds}
        error={message("groupIds")}
        busy={busy}
        groups={choices.groups}
        words={words.shared.covers}
        onCovers={(covers) => set("covers", covers)}
        onGroups={(ids) => set("groupIds", ids)}
      />
      <KpiFields {...shared} kpis={choices.kpis} />
      <SchedulesSendField
        value={values.listId}
        error={message("listId")}
        busy={busy}
        lists={choices.lists}
        canOpenLists={choices.canLists}
        words={words}
        onChange={(id) => set("listId", id)}
        onOpenLists={props.onOpenLists}
      />
      <FormatsFields {...shared} />
      <SchedulesWaitFields
        chosen={values.waitSourceIds}
        minutes={values.waitMinutes}
        error={message("waitMinutes")}
        busy={busy}
        sources={choices.sources}
        words={words}
        onChosen={(ids) => set("waitSourceIds", ids)}
        onMinutes={(minutes) => set("waitMinutes", minutes)}
      />
    </>
  );
}
// J12's schedule fields (J12 §4): name, O10's cadence, time, KPI and format parts (P103), covers, the list, and the wait for files.

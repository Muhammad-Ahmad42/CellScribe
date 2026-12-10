"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { infoGlyph } from "@/components/ui/icons";

import type { useNewReport } from "../hooks/use-new-report";
import type { NewReportWords } from "../lib/new-report-words";
import { CoversFields } from "./covers-fields";
import { FormatsFields } from "./formats-fields";
import { KpiFields } from "./kpi-fields";
import type { FieldsProps } from "./new-report-fields";
import { NewReportChoice } from "./new-report-choice";
import { PeriodFields } from "./period-fields";
import { ScheduleOptionFields } from "./schedule-option-fields";
import { SendFields } from "./send-fields";

type Controls = ReturnType<typeof useNewReport>;

type NewReportFormProps = {
  controls: Controls;
  words: NewReportWords;
  onOpenLists: () => void;
};

export function NewReportForm({
  controls,
  words,
  onOpenLists,
}: NewReportFormProps) {
  const { choices, api, send, canLists, canSchedule, noList } = controls;
  const { values, set, form } = api;
  const shared: FieldsProps = {
    values,
    set,
    words,
    busy: send.busy,
    errors: form.formState.errors,
  };
  const reason = !canSchedule
    ? words.schedule.needs
    : noList
      ? words.sends.empty
      : null;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void send.submit();
      }}
      className="flex flex-col gap-4"
    >
      {api.restored ? (
        <Banner tone="info" compact icon={infoGlyph}>
          <span className="flex flex-wrap items-center gap-2">
            {words.head.restored}
            <Button kind="tertiary" size="sm" onClick={api.startAgain}>
              {words.head.startAgain}
            </Button>
          </span>
        </Banner>
      ) : null}
      <PeriodFields {...shared} zone={api.zone} />
      <CoversFields {...shared} groups={choices.groups} />
      <KpiFields {...shared} kpis={choices.kpis} />
      <SendFields
        {...shared}
        lists={choices.lists}
        canOpenLists={canLists}
        onOpenLists={onOpenLists}
      />
      {values.listId ? <FormatsFields {...shared} /> : null}
      <Divider />
      <NewReportChoice
        type="checkbox"
        label={words.schedule.box}
        help={reason ? undefined : words.schedule.line}
        reason={reason}
        checked={values.scheduled}
        busy={send.busy}
        onChoose={(checked) => set("scheduled", checked)}
      />
      {values.scheduled ? (
        <ScheduleOptionFields {...shared} zone={api.zone} />
      ) : null}
    </form>
  );
}
// O10's form body (O10 §4): the restored-draft banner, then period, covers, KPIs, sends-to, formats, and the schedule box with its fields.

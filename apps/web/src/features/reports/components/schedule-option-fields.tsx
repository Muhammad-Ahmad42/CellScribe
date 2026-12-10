"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fillTemplate, weekdayName } from "@/lib/format";

import type { NewReportWords } from "../lib/new-report-words";
import { CADENCES } from "../schemas/new-report-schema";
import { errorOf, type FieldsProps } from "./new-report-fields";
import { NewReportChoice } from "./new-report-choice";
import { NewReportFieldset } from "./new-report-fieldset";

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });

function ordinal(day: number, words: NewReportWords["schedule"]["ordinal"]) {
  const form = ordinals.select(day) as keyof typeof words;
  return fillTemplate(words[form] ?? words.other, { n: day });
}

const options = (values: number[], label: (value: number) => string) =>
  values.map((value) => ({ value: String(value), label: label(value) }));

export function ScheduleOptionFields(props: FieldsProps & { zone: string }) {
  const { values, errors, busy, words, set, zone } = props;
  const text = words.schedule;
  const lines = {
    daily: text.dailyLine,
    weekly: text.weeklyLine,
    monthly: text.monthlyLine,
  };
  const names = {
    daily: text.daily,
    weekly: text.weekly,
    monthly: text.monthly,
  };
  return (
    <>
      <NewReportFieldset legend={text.often} field="cadence">
        {CADENCES.map((cadence) => (
          <NewReportChoice
            key={cadence}
            name="cadence"
            label={names[cadence]}
            help={lines[cadence]}
            checked={values.cadence === cadence}
            busy={busy}
            onChoose={() => set("cadence", cadence)}
          />
        ))}
      </NewReportFieldset>
      {values.cadence === "weekly" ? (
        <Field
          data-field="weekday"
          label={text.day}
          error={errorOf(errors, "weekday")}
        >
          {(control) => (
            <Select
              {...control}
              below
              placeholder={text.dayPlaceholder}
              options={options([1, 2, 3, 4, 5, 6, 7], weekdayName)}
              value={values.weekday || undefined}
              onValueChange={(day) => !busy && set("weekday", day)}
            />
          )}
        </Field>
      ) : null}
      {values.cadence === "monthly" ? (
        <Field
          data-field="monthDay"
          label={text.monthDay}
          error={errorOf(errors, "monthDay")}
        >
          {(control) => (
            <Select
              {...control}
              below
              placeholder={text.monthDayPlaceholder}
              options={options(
                Array.from({ length: 28 }, (_, index) => index + 1),
                (day) => ordinal(day, text.ordinal),
              )}
              value={values.monthDay || undefined}
              onValueChange={(day) => !busy && set("monthDay", day)}
            />
          )}
        </Field>
      ) : null}
      <Field
        data-field="time"
        label={text.time}
        help={fillTemplate(text.timeHelp, { zone })}
        error={errorOf(errors, "time")}
      >
        {(control) => (
          <Input
            {...control}
            type="time"
            value={values.time}
            readOnly={busy}
            onChange={(event) => set("time", event.target.value)}
          />
        )}
      </Field>
    </>
  );
}
// O10's schedule fields (O10 §4, §8): "How often" with P81's lines, "Day" or "Day of the month", and "Time", as J12 has them.

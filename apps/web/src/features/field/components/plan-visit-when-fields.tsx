"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import type { PlanVisit } from "../hooks/use-plan-visit";
import type { VisitsFormWords } from "../lib/visits-form-words";

type PlanVisitWhenFieldsProps = {
  planning: PlanVisit;
  words: VisitsFormWords;
  zone: string;
  today: string;
};

export function PlanVisitWhenFields(props: PlanVisitWhenFieldsProps) {
  const { planning, words, zone, today } = props;
  const { form, values, set } = planning;
  const { errors } = form.formState;
  return (
    <div className="grid grid-cols-2 gap-4 max-tablet:grid-cols-1">
      <Field
        label={words.day.label}
        help={fillTemplate(words.day.help, { zone })}
        error={errors.day?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="date"
            min={today}
            value={values.day}
            onChange={(event) => set("day", event.target.value)}
          />
        )}
      </Field>
      <Field
        label={words.time.label}
        help={fillTemplate(words.time.help, { zone })}
        error={errors.time?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="time"
            value={values.time}
            onChange={(event) => set("time", event.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
// The plan form's Day and Due by (K13 §4): the browser's own date and time inputs, one row that wraps, read in the workspace's zone.

"use client";

import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { displayName, fillTemplate } from "@/lib/format";

import type { ServiceHealthWords } from "../lib/service-health-words";
import type { GrantValues } from "../schemas/support-grant-form-schema";
import type { SupportPerson } from "../schemas/support-grants-schema";

type SupportGrantFieldsProps = {
  methods: UseFormReturn<GrantValues>;
  people: SupportPerson[];
  form: ServiceHealthWords["form"];
};

const HOURS = ["24", "72", "168"] as const;

export function SupportGrantFields(props: SupportGrantFieldsProps) {
  const { methods, people, form } = props;
  const { control, register, formState } = methods;
  const lastsId = useId();
  const options = people.map((person) => ({
    value: person.id,
    label: fillTemplate(form.personOption, {
      name: displayName(person.display_name),
      team: displayName(person.team_label),
    }),
  }));
  const durations = HOURS.map((value) => ({
    value,
    label: form[`hours${value}`],
  }));
  return (
    <>
      <Field label={form.person} error={formState.errors.granteeId?.message}>
        {(field) => (
          <Controller
            control={control}
            name="granteeId"
            render={({ field: { value, onChange } }) => (
              <Select
                {...field}
                options={options}
                value={value || undefined}
                placeholder={form.personPlaceholder}
                onValueChange={onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label={form.reason}
        help={form.reasonHelp}
        error={formState.errors.reason?.message}
      >
        {(field) => <Textarea {...field} {...register("reason")} />}
      </Field>
      <div className="flex min-w-0 flex-col gap-field">
        <span id={lastsId} className="text-label tracking-label text-text">
          {form.lasts}
        </span>
        <Controller
          control={control}
          name="hours"
          render={({ field: { value, onChange } }) => (
            <div className="max-w-full overflow-x-auto">
              <SegmentedControl
                aria-labelledby={lastsId}
                options={durations}
                value={value}
                onChange={onChange}
              />
            </div>
          )}
        />
        <span className="text-meta text-text-muted">{form.help}</span>
      </div>
    </>
  );
}
// The grant form's three fields (J21 §8): the support person, the reason with its help, and how long the access lasts.

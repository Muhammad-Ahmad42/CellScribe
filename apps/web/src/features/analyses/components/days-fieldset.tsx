"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";

import type { StartWords } from "../lib/start-words";
import type { StartValues } from "../schemas/start-analysis-schema";
import { StartFieldset } from "./start-fieldset";

type DaysFieldsetProps = {
  values: StartValues;
  options: { value: string; label: string }[];
  errors: { firstDay?: string; lastDay?: string };
  busy: boolean;
  words: StartWords["days"];
  legend: string;
  onChoose: (field: "firstDay" | "lastDay", day: string) => void;
};

const FIELD = "min-w-0 grow basis-split-side";

export function DaysFieldset(props: DaysFieldsetProps) {
  const { values, options, errors, busy, words, legend } = props;
  if (values.data === "files") {
    return (
      <StartFieldset legend={legend} field="days">
        <p className="text-secondary text-text-muted">{words.fromFiles}</p>
      </StartFieldset>
    );
  }
  const choose = (field: "firstDay" | "lastDay") => (day: string) => {
    if (!busy) props.onChoose(field, day);
  };
  return (
    <StartFieldset legend={legend} field="days">
      <div className="flex flex-wrap gap-3">
        {(["firstDay", "lastDay"] as const).map((field) => (
          <Field
            key={field}
            data-field={field}
            label={field === "firstDay" ? words.first : words.last}
            help={field === "firstDay" ? words.help : undefined}
            error={errors[field]}
            className={FIELD}
          >
            {(control) => (
              <Select
                {...control}
                below
                options={options}
                value={values[field] || undefined}
                onValueChange={choose(field)}
              />
            )}
          </Field>
        ))}
      </div>
    </StartFieldset>
  );
}
// E2's days (E2 §4, §6): First day and Last day over the loaded days, side by side and wrapping, or the line for new files.

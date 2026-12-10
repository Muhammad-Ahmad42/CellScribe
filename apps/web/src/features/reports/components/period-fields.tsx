"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import { errorOf, type FieldsProps } from "./new-report-fields";
import { NewReportFieldset } from "./new-report-fieldset";

const FIELD = "min-w-0 grow basis-split-side";

export function PeriodFields(props: FieldsProps & { zone: string }) {
  const { values, errors, busy, words, set, zone } = props;
  const { period } = words;
  return (
    <NewReportFieldset legend={period.legend} field="period">
      <div className="flex flex-wrap gap-3">
        {(["firstDay", "lastDay"] as const).map((field) => (
          <Field
            key={field}
            data-field={field}
            label={field === "firstDay" ? period.first : period.last}
            error={errorOf(errors, field)}
            className={FIELD}
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values[field]}
                readOnly={busy}
                onChange={(event) => set(field, event.target.value)}
              />
            )}
          </Field>
        ))}
      </div>
      <span className="text-meta text-text-muted">
        {fillTemplate(period.help, { zone })}
      </span>
    </NewReportFieldset>
  );
}
// O10's period (O10 §4): the browser's own date inputs side by side, with the help line naming the workspace zone.

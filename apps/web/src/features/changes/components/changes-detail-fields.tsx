"use client";

import { useId } from "react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fillTemplate, formatCount } from "@/lib/format";

import type { ChangesRegister } from "../hooks/use-changes-register";
import type { ChangesWords } from "../lib/changes-words";

type ChangesDetailFieldsProps = {
  register: ChangesRegister;
  words: ChangesWords;
  errorOf: (field: "rollback" | "reference" | "kpi") => string | undefined;
};

const NONE = "none";

export function ChangesDetailFields(props: ChangesDetailFieldsProps) {
  const { register, words, errorOf } = props;
  const { api, send, kpiOptions } = register;
  const { form } = words;
  const countId = useId();
  const count = formatCount(api.values.rollback.length);
  const options = [
    { value: NONE, label: form.kpiNone },
    ...kpiOptions.map(({ code, name }) => ({ value: code, label: name })),
  ];
  return (
    <>
      <Field
        label={form.rollback}
        help={form.rollbackHelp}
        error={errorOf("rollback")}
      >
        {(control) => (
          <>
            <Textarea
              {...control}
              name="rollback"
              aria-describedby={[control["aria-describedby"], countId]
                .filter(Boolean)
                .join(" ")}
              value={api.values.rollback}
              readOnly={send.busy}
              onChange={(event) => api.set("rollback", event.target.value)}
            />
            <span
              id={countId}
              className="text-meta text-text-muted tabular-nums"
            >
              {fillTemplate(form.rollbackCount, { count })}
            </span>
          </>
        )}
      </Field>
      <Field
        label={form.reference}
        help={form.referenceHelp}
        error={errorOf("reference")}
        className="tablet:w-1/2"
      >
        {(control) => (
          <Input
            {...control}
            name="reference"
            placeholder={form.referencePlaceholder}
            value={api.values.reference}
            readOnly={send.busy}
            onChange={(event) => api.set("reference", event.target.value)}
          />
        )}
      </Field>
      <Field label={form.kpi} help={form.kpiHelp} error={errorOf("kpi")}>
        {(control) => (
          <Select
            {...control}
            options={options}
            value={api.values.kpi || NONE}
            disabled={send.busy}
            onValueChange={(value) =>
              api.set("kpi", value === NONE ? "" : value)
            }
          />
        )}
      </Field>
    </>
  );
}
// D9's rollback plan with its counter, the change reference at half width, and the optional KPI it should improve (D9 §4, §8, Q2).

"use client";

import { fillTemplate } from "@/lib/format";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { PlanVisit } from "../hooks/use-plan-visit";
import type { VisitsFormWords } from "../lib/visits-form-words";
import { PlanVisitChangeField } from "./plan-visit-change-field";
import { PlanVisitKindField } from "./plan-visit-kind-field";
import { VisitsCellPicker } from "./visits-cell-picker";

type PlanVisitFieldsProps = {
  planning: PlanVisit;
  words: VisitsFormWords;
  onSay: (message: string) => void;
};

export function PlanVisitFields({
  planning,
  words,
  onSay,
}: PlanVisitFieldsProps) {
  const { form, values, set, choices, search } = planning;
  const { errors } = form.formState;
  const say = ({ cell, added }: { cell: string; added: boolean }) =>
    onSay(
      fillTemplate(added ? words.cells.added : words.cells.removed, { cell }),
    );
  return (
    <>
      <PlanVisitKindField
        value={values.kind}
        words={words}
        onChange={planning.chooseKind}
      />
      {values.kind === "change" ? (
        <PlanVisitChangeField
          value={values.changeId}
          changes={choices.changes.resource.data?.data ?? []}
          error={errors.changeId?.message}
          words={words}
          onChange={planning.chooseChange}
        />
      ) : null}
      <Field
        label={words.cells.label}
        help={words.cells.help}
        error={errors.cells?.message}
      >
        {(control) => (
          <VisitsCellPicker
            control={control}
            value={values.cells}
            search={search}
            words={words}
            onChange={(next) => set("cells", next)}
            onSay={say}
          />
        )}
      </Field>
      <Field
        label={words.reason.label}
        help={words.reason.help}
        error={errors.reason?.message}
      >
        {(control) => (
          <Input
            {...control}
            placeholder={words.reason.placeholder}
            value={values.reason}
            onChange={(event) => set("reason", event.target.value)}
          />
        )}
      </Field>
    </>
  );
}
// The plan form's first fields (K13 §4, §8): Kind, Change for a change validation, Cells and Reason.

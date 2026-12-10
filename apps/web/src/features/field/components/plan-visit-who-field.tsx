"use client";

import { Banner } from "@/components/ui/banner";
import { Field } from "@/components/ui/field";
import { infoGlyph } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";

import type { PlanVisit } from "../hooks/use-plan-visit";
import type { VisitsFormWords } from "../lib/visits-form-words";

const LATER = "later";

export function PlanVisitWhoField({
  planning,
  words,
}: {
  planning: PlanVisit;
  words: VisitsFormWords;
}) {
  const { form, values, set, people } = planning;
  const list = people.resource.data?.data ?? [];
  const settled =
    people.resource.status !== "idle" && people.resource.status !== "loading";
  if (settled && list.length === 0) {
    return (
      <Banner tone="info" compact icon={infoGlyph}>
        {words.assignee.none}
      </Banner>
    );
  }
  const options = [
    { value: LATER, label: words.assignee.later },
    ...list.map(({ id, name }) => ({ value: id, label: name })),
  ];
  return (
    <Field
      label={words.assignee.label}
      error={form.formState.errors.assigneeId?.message}
    >
      {(control) => (
        <Select
          {...control}
          options={options}
          value={values.assigneeId || LATER}
          onValueChange={(id) => set("assigneeId", id === LATER ? "" : id)}
        />
      )}
    </Field>
  );
}
// The plan form's Field engineer (K13 §8): "Assign later" first, or the info banner when the workspace has no field engineers.

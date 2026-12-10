"use client";

import { visitWhereValues } from "@cellscribe/contracts";

import { Field } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { pluralTemplate } from "@/lib/format";

import type { PlanVisit } from "../hooks/use-plan-visit";
import type { VisitsFormWords } from "../lib/visits-form-words";
import { VisitsPointsSection } from "./visits-points-section";

type PlanVisitTestFieldsProps = {
  planning: PlanVisit;
  words: VisitsFormWords;
  workspaceId: string;
};

export function PlanVisitTestFields(props: PlanVisitTestFieldsProps) {
  const { planning, words, workspaceId } = props;
  const { form, values, set, choices, points } = planning;
  const plans = choices.plans.resource.data?.data ?? [];
  const options = plans.map(({ id, name }) => ({ value: id, label: name }));
  const where = visitWhereValues.map((value) => ({
    value,
    label: words.where[value],
  }));
  const proposed = points.resource.data?.data.length ?? 0;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 max-tablet:grid-cols-1">
        <Field
          label={words.testPlan.label}
          error={form.formState.errors.planId?.message}
        >
          {(control) => (
            <Select
              {...control}
              options={options}
              value={values.planId || undefined}
              placeholder={words.testPlan.label}
              onValueChange={(id) => set("planId", id)}
            />
          )}
        </Field>
        <Field label={words.where.label}>
          {() => (
            <SegmentedControl
              aria-label={words.where.label}
              options={where}
              value={values.where}
              onChange={(next) => {
                const found = visitWhereValues.find((each) => each === next);
                if (found) set("where", found);
              }}
            />
          )}
        </Field>
      </div>
      {values.kind === "change" ? (
        <Field
          label={words.points.label}
          help={
            proposed ? pluralTemplate(words.points.count, proposed) : undefined
          }
        >
          {() => (
            <VisitsPointsSection
              resource={points.resource}
              hasCells={values.cells.length > 0}
              workspaceId={workspaceId}
              words={words}
              onRetry={points.retry}
            />
          )}
        </Field>
      ) : null}
    </>
  );
}
// The plan form's Test plan, Where to test and, for a change validation, the proposed Test points (K13 §4, §8).

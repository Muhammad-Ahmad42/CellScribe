import { visitKindValues } from "@cellscribe/contracts";

import { Field } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { VisitKind } from "../schemas/visits-schema";

type PlanVisitKindFieldProps = {
  value: VisitKind;
  words: VisitsFormWords;
  onChange: (kind: VisitKind) => void;
};

export function PlanVisitKindField({
  value,
  words,
  onChange,
}: PlanVisitKindFieldProps) {
  const options = visitKindValues.map((kind) => ({
    value: kind,
    label: words.kind[kind],
  }));
  return (
    <Field label={words.kind.label}>
      {() => (
        <SegmentedControl
          aria-label={words.kind.label}
          options={options}
          value={value}
          onChange={(next) => {
            const kind = visitKindValues.find((each) => each === next);
            if (kind) onChange(kind);
          }}
        />
      )}
    </Field>
  );
}
// The plan form's Kind (K13 §4): four choices in a segmented control, the chosen one pressed.

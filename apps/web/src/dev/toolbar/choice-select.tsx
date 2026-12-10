"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";

export interface ChoiceOption {
  value: string;
  label: string;
}

interface ChoiceSelectProps {
  label: string;
  value: string;
  options: readonly ChoiceOption[];
  onChoose(value: string): void;
}

export function ChoiceSelect({
  label,
  value,
  options,
  onChoose,
}: ChoiceSelectProps) {
  return (
    <Field label={label}>
      {(control) => (
        <Select
          {...control}
          value={value}
          options={[...options]}
          onValueChange={onChoose}
        />
      )}
    </Field>
  );
}
// A toolbar choice: the kit's Select under the kit's Field label, with Radix Select's keyboard use.

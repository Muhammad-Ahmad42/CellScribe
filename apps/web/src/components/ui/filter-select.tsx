"use client";

import { mergeClasses } from "@/lib/styling/variants";

import { Field } from "./field";
import { Select } from "./select";

export type FilterOption = {
  value: string;
  label: string;
  count?: number | string;
};

type FilterSelectProps = {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

export function optionText({ label, count }: FilterOption): string {
  return count === undefined ? label : `${label} · ${count}`;
}

export function FilterSelect({
  label,
  options,
  value,
  onValueChange,
  className,
}: FilterSelectProps) {
  const choices = options.map((option) => ({
    value: option.value,
    label: optionText(option),
  }));
  return (
    <Field label={label} className={mergeClasses("tablet:w-fit", className)}>
      {(control) => (
        <Select
          {...control}
          options={choices}
          value={value}
          onValueChange={onValueChange}
        />
      )}
    </Field>
  );
}
// A list filter as a labelled dropdown (P257), as on F2: one choice from its options, each with an optional count.

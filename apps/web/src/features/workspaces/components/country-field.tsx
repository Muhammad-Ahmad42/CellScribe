"use client";

import { useMemo } from "react";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { countryOptions } from "@/lib/format";

type CountryFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (country: string) => void;
};

export function CountryField({
  label,
  placeholder,
  value,
  error,
  disabled,
  onChange,
}: CountryFieldProps) {
  const options = useMemo(() => countryOptions(), []);
  return (
    <Field label={label} error={error}>
      {(control) => (
        <Select
          {...control}
          options={options}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          below
          className="h-control-touch"
          onValueChange={onChange}
        />
      )}
    </Field>
  );
}
// B2's country select (B2 §6): the ISO 3166-1 countries by name in the locale, sorted, with typeahead from the Select.

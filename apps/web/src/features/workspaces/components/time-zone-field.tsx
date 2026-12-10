"use client";

import { useMemo } from "react";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { now } from "@/lib/clock";
import { zoneOptions } from "@/lib/format";

type TimeZoneFieldProps = {
  label: string;
  placeholder: string;
  help: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (zone: string) => void;
};

export function TimeZoneField({
  label,
  placeholder,
  help,
  value,
  error,
  disabled,
  onChange,
}: TimeZoneFieldProps) {
  const options = useMemo(() => zoneOptions(now()), []);
  return (
    <Field label={label} help={help} error={error}>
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
// B3's time zone select (B3 §6): the IANA zones as "Area/City · UTC±hh:mm", typeahead on the zone name, starting at the browser's zone.

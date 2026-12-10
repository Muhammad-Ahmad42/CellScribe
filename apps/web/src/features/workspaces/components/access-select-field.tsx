"use client";

import { type Control, Controller } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import type { AddMemberValues } from "../schemas/add-member-schema";

type AccessSelectFieldProps = {
  control: Control<AddMemberValues>;
  name: keyof AddMemberValues;
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  error?: string;
  help?: string;
  loading: boolean;
  disabled: boolean;
};

export function AccessSelectField(props: AccessSelectFieldProps) {
  const { control, name, label, placeholder, options, loading } = props;
  return (
    <Field label={label} error={props.error} help={props.help}>
      {(described) =>
        loading ? (
          <Skeleton className="h-skeleton-block" />
        ) : (
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <Select
                {...described}
                className="pointer-coarse:h-control-touch"
                value={field.value}
                onValueChange={field.onChange}
                disabled={props.disabled}
                placeholder={placeholder}
                options={options}
              />
            )}
          />
        )
      }
    </Field>
  );
}
// One of I2's form fields (I2 §4): a labelled Select bound to React Hook Form, its error or help under it, or a block while choices load.

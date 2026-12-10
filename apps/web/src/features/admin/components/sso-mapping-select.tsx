"use client";

import { useId } from "react";
import { Controller } from "react-hook-form";

import { Select } from "@/components/ui/select";

import type { SsoForm } from "../hooks/use-sso-form";
import { problemText } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";
import { SsoMappingCell } from "./sso-mapping-cell";

type SsoMappingSelectProps = {
  api: SsoForm;
  index: number;
  name: "role" | "workspace_id";
  options: { value: string; label: string }[];
  label: string;
  placeholder: string;
  words: SsoWords;
};

export function SsoMappingSelect(props: SsoMappingSelectProps) {
  const { api, index, name, options, label, placeholder, words } = props;
  const id = useId();
  const message = api.form.formState.errors.mappings?.[index]?.[name]?.message;
  const error = problemText(message, words);
  const errorId = `${id}-error`;
  return (
    <SsoMappingCell {...{ label, error, errorId }} htmlFor={id}>
      <Controller
        control={api.form.control}
        name={`mappings.${index}.${name}`}
        render={({ field }) => (
          <Select
            id={id}
            options={options}
            value={field.value}
            placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onValueChange={field.onChange}
          />
        )}
      />
    </SsoMappingCell>
  );
}
// A Role or Workspace select of one J5 mapping row (J5 §6.2): labelled for its group, with its message under it.

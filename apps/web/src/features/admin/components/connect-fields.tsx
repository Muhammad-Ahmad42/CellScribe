"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

import type { IntegrationsWords } from "../lib/integrations-words";
import type { ConnectValues } from "../schemas/integrations-form-schema";
import type { IntegrationKindOption } from "../schemas/integrations-schema";

type ConnectFieldsProps = {
  methods: UseFormReturn<ConnectValues>;
  options: readonly IntegrationKindOption[];
  words: IntegrationsWords["connect"];
};

export function ConnectFields(props: ConnectFieldsProps) {
  const { methods, options, words } = props;
  const { control, register, formState, watch } = methods;
  const { errors } = formState;
  const kind = options.find((each) => each.kind === watch("kind"));
  const choices = options.map((each) => ({
    value: each.kind,
    label: each.label,
  }));
  return (
    <>
      <Field label={words.kind} error={errors.kind?.message}>
        {(field) => (
          <Controller
            control={control}
            name="kind"
            render={({ field: { value, onChange } }) => (
              <Select
                {...field}
                options={choices}
                value={value || undefined}
                placeholder={words.kindPlaceholder}
                onValueChange={onChange}
              />
            )}
          />
        )}
      </Field>
      <Field label={words.name} error={errors.name?.message}>
        {(field) => (
          <Input {...field} {...register("name")} autoComplete="off" />
        )}
      </Field>
      {kind?.fields.map((each) => {
        const secret = each.secret || each.key === "secret";
        return (
          <Field
            key={each.key}
            label={each.label}
            error={errors[each.key]?.message}
          >
            {(field) => (
              <Input
                {...field}
                {...register(each.key)}
                type={secret ? "password" : "text"}
                autoComplete={secret ? "new-password" : "off"}
                spellCheck={false}
              />
            )}
          </Field>
        );
      })}
    </>
  );
}
// The connect form's fields (J15 §6.1): the kind, the name and the fields that kind lists; a secret is typed, never shown back.

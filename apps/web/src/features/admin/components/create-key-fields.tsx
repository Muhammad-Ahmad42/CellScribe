"use client";

import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { IntegrationsWords } from "../lib/integrations-words";
import type { KeyValues } from "../schemas/api-key-form-schema";
import type { ApiKeyScope } from "../schemas/api-keys-schema";

type CreateKeyFieldsProps = {
  methods: UseFormReturn<KeyValues>;
  scopes: ApiKeyScope[];
  words: IntegrationsWords["create"];
};

export function CreateKeyFields(props: CreateKeyFieldsProps) {
  const { methods, scopes, words } = props;
  const { register, formState } = methods;
  const { errors } = formState;
  const legend = useId();
  const scopeError = errors.scopes?.message;
  return (
    <>
      <Field label={words.name} error={errors.name?.message}>
        {(field) => (
          <Input {...field} {...register("name")} autoComplete="off" />
        )}
      </Field>
      <fieldset
        aria-describedby={scopeError ? `${legend}-error` : undefined}
        className="flex min-w-0 flex-col gap-field"
      >
        <legend className="text-label tracking-label text-text">
          {words.scopes}
        </legend>
        {scopes.map((each) => (
          <Checkbox
            key={each.scope}
            label={each.label}
            value={each.scope}
            aria-invalid={scopeError ? true : undefined}
            {...register("scopes")}
          />
        ))}
        {scopeError ? (
          <span id={`${legend}-error`} className="text-meta text-critical">
            {scopeError}
          </span>
        ) : null}
      </fieldset>
      <Field label={words.expires} error={errors.expires_on?.message}>
        {(field) => (
          <Input {...field} {...register("expires_on")} type="date" />
        )}
      </Field>
    </>
  );
}
// The create-key fields (J15 §8): the key name, the scopes the API lists as checkboxes, and the expiry day.

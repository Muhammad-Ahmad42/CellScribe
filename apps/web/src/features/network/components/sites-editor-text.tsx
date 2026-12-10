"use client";

import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { SitesWords } from "../lib/sites-words";
import type { SitesCorrectionValues } from "../schemas/sites-correction-schema";

type TextName = Exclude<
  keyof SitesCorrectionValues,
  "region_id" | "cluster_id"
>;

type SitesEditorTextProps = {
  form: UseFormReturn<SitesCorrectionValues>;
  name: TextName;
  label: string;
  words: SitesWords;
  numeric?: boolean;
};

export function SitesEditorText(props: SitesEditorTextProps) {
  const { form, name, label, words, numeric } = props;
  const message = form.formState.errors[name]?.message;
  const error =
    message && message in words.rules
      ? words.rules[message as keyof SitesWords["rules"]]
      : message;
  return (
    <Field label={label} error={error}>
      {(control) => (
        <Input
          {...control}
          {...form.register(name)}
          inputMode={numeric ? "decimal" : undefined}
          className={numeric ? "tabular-nums" : undefined}
          autoComplete="off"
        />
      )}
    </Field>
  );
}
// One typed field of J9's editor (J9 §6.2, §8): its label, its input in React Hook Form, and its message from the spec's words.

"use client";

import type { UseFormReturn } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListFormValues } from "../schemas/recipient-list-change-schema";

type RecipientListKindProps = {
  form: UseFormReturn<ListFormValues>;
  words: RecipientListWords["form"];
};

export function RecipientListKind({ form, words }: RecipientListKindProps) {
  const choices = [
    { value: "internal", label: words.internal, help: words.internalHelp },
    { value: "external", label: words.external, help: words.externalHelp },
  ] as const;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-label tracking-label text-text">
        {words.kind}
      </legend>
      {choices.map((choice) => (
        <Checkbox
          key={choice.value}
          type="radio"
          align="start"
          value={choice.value}
          {...form.register("audience")}
          label={
            <span className="flex flex-col">
              <span>{choice.label}</span>
              <span className="text-secondary text-text-muted">
                {choice.help}
              </span>
            </span>
          }
        />
      ))}
    </fieldset>
  );
}
// The list's kind in J11's form, V1 only and when creating (P80): Internal or External as radio rows, each with its line.

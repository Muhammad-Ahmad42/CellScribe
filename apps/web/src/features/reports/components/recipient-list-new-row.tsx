"use client";

import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListFormValues } from "../schemas/recipient-list-change-schema";

type RecipientListNewRowProps = {
  index: number;
  form: UseFormReturn<ListFormValues>;
  words: RecipientListWords["form"];
  onDrop: () => void;
};

export function RecipientListNewRow({
  index,
  form,
  words,
  onDrop,
}: RecipientListNewRowProps) {
  const n = index + 1;
  const errors = form.formState.errors.added?.[index];
  return (
    <li
      data-new-row={index}
      className="flex items-start gap-2 max-tablet:flex-col max-tablet:items-stretch"
    >
      <Field
        label={words.address}
        error={errors?.address?.message}
        className="grow"
      >
        {(control) => (
          <Input
            {...control}
            {...form.register(`added.${index}.address`)}
            type="email"
            autoComplete="off"
            aria-label={fillTemplate(words.addressN, { n })}
            placeholder={words.addressPlaceholder}
          />
        )}
      </Field>
      <Field
        label={words.memberName}
        error={errors?.name?.message}
        className="grow"
      >
        {(control) => (
          <Input
            {...control}
            {...form.register(`added.${index}.name`)}
            autoComplete="off"
            aria-label={fillTemplate(words.memberNameN, { n })}
            placeholder={words.namePlaceholder}
          />
        )}
      </Field>
      <IconButton
        icon={xGlyph}
        size="sm"
        label={fillTemplate(words.dropRow, { n })}
        className="mt-6 max-tablet:mt-0 max-tablet:self-end"
        onClick={onDrop}
      />
    </li>
  );
}
// A new address row in J11's form (J11 §4 item 7, §12): "Address {n}" and "Name {n}" with their messages, and its small remove button.

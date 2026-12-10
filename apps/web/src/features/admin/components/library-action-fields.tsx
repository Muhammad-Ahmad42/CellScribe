"use client";

import { Controller } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fillTemplate } from "@/lib/format";

import type { LibraryActionFormApi } from "../hooks/use-library-action-form";
import { CAUSE_FIELD_ID } from "../lib/action-library-ids";
import type { CauseOption } from "../lib/action-library-view";
import type { ActionLibraryWords } from "../lib/action-library-words";
import { LibraryActionHintsFieldset } from "./library-action-hints-fieldset";

type FieldsProps = {
  api: LibraryActionFormApi;
  causes: CauseOption[];
  words: ActionLibraryWords;
  ruleText: (message: string | undefined) => string | undefined;
};

export function LibraryActionFields(props: FieldsProps) {
  const { api, causes, words, ruleText } = props;
  const { form } = api;
  const { errors } = form.formState;
  const { form: copy } = words;
  const options = causes.map(({ value, family, cause }) => ({
    value,
    label: fillTemplate(copy.causeOption, { family, cause }),
  }));
  return (
    <>
      <Field
        id={CAUSE_FIELD_ID}
        label={copy.cause}
        error={ruleText(errors.cause?.message)}
      >
        {(control) => (
          <Controller
            control={form.control}
            name="cause"
            render={({ field }) => (
              <Select
                {...control}
                options={options}
                placeholder={copy.choose}
                value={field.value || undefined}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label={copy.action}
        help={copy.actionHelp}
        error={ruleText(errors.title?.message)}
      >
        {(control) => <Input {...control} {...form.register("title")} />}
      </Field>
      <Field
        label={copy.owner}
        help={copy.ownerHelp}
        error={ruleText(errors.owner?.message)}
      >
        {(control) => <Input {...control} {...form.register("owner")} />}
      </Field>
      <Field
        label={copy.reference}
        help={copy.referenceHelp}
        error={ruleText(errors.reference?.message)}
      >
        {(control) => <Input {...control} {...form.register("reference")} />}
      </Field>
      <LibraryActionHintsFieldset {...{ api, words, ruleText }} />
    </>
  );
}
// J13's fields (J13 §4.2): Cause over the families' causes, Action, Owner and Reference with their help, then the hints.

"use client";

import { Controller, useWatch } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fillTemplate } from "@/lib/format";

import type { LibraryActionFormApi } from "../hooks/use-library-action-form";
import { parameterId } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import { PARAMETERS } from "../lib/library-action-parameters";

type HintRowProps = {
  api: LibraryActionFormApi;
  index: number;
  words: ActionLibraryWords;
  ruleText: (message: string | undefined) => string | undefined;
  onRemove: () => void;
};

export function LibraryActionHintRow(props: HintRowProps) {
  const { api, index, words, ruleText, onRemove } = props;
  const { form } = api;
  const parameter = useWatch({
    control: form.control,
    name: `hints.${index}.parameter`,
  });
  const errors = form.formState.errors.hints?.[index];
  const options = PARAMETERS.map((value) => ({
    value,
    label: words.parameters[value],
  }));
  const name = words.parameters[parameter];
  return (
    <div id={parameterId(index)} className="flex flex-wrap items-start gap-3">
      <Field
        label={words.form.parameter}
        error={ruleText(errors?.parameter?.message)}
        className="basis-cause-name-min max-tablet:grow"
      >
        {(control) => (
          <Controller
            control={form.control}
            name={`hints.${index}.parameter`}
            render={({ field }) => (
              <Select
                {...control}
                options={options}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label={words.form.hint}
        error={ruleText(errors?.text?.message)}
        className="min-w-0 grow basis-0 max-tablet:order-last max-tablet:basis-full"
      >
        {(control) => (
          <Input {...control} {...form.register(`hints.${index}.text`)} />
        )}
      </Field>
      <IconButton
        size="sm"
        icon={xGlyph}
        className="mt-6"
        label={fillTemplate(words.form.removeHint, { parameter: name })}
        onClick={onRemove}
      />
    </div>
  );
}
// One J13 hint row (J13 §4.2): the Parameter over the plan's five, the Hint, and its remove button, each message under its field.

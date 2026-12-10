"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { plusGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import type { ListFormControls } from "../hooks/use-recipient-list-form";
import type { RecipientListWords } from "../lib/recipient-list-words";
import { RecipientListKind } from "./recipient-list-kind";
import { RecipientListMemberRow } from "./recipient-list-member-row";
import { RecipientListNewRow } from "./recipient-list-new-row";

type RecipientListFormProps = {
  controls: ListFormControls;
  words: RecipientListWords;
  showKind: boolean;
};

export function RecipientListForm({
  controls,
  words,
  showKind,
}: RecipientListFormProps) {
  const { form, values, counts, added } = controls;
  const own = words.form;
  const errors = form.formState.errors;
  const summary =
    fillTemplate(own.summary, { adds: counts.adds, removes: counts.removes }) +
    (counts.renamed ? own.renamed : "");
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field label={own.name} help={own.nameHelp} error={errors.name?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register("name")}
            autoComplete="off"
            data-list-name
          />
        )}
      </Field>
      {showKind ? <RecipientListKind form={form} words={own} /> : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label tracking-label text-text">
          {own.members}
        </legend>
        {values.existing.length ? (
          <ul className="flex flex-col">
            {values.existing.map((row, index) => (
              <RecipientListMemberRow
                key={row.address}
                row={row}
                words={own}
                onToggle={() => controls.toggle(index)}
              />
            ))}
          </ul>
        ) : null}
        <ul className="flex flex-col gap-3">
          {added.fields.map((field, index) => (
            <RecipientListNewRow
              key={field.id}
              index={index}
              form={form}
              words={own}
              onDrop={() => added.remove(index)}
            />
          ))}
        </ul>
        {errors.root?.members?.message ? (
          <p role="alert" className="text-meta text-critical">
            {errors.root.members.message}
          </p>
        ) : null}
        <Button
          kind="tertiary"
          size="sm"
          icon={plusGlyph}
          className="self-start"
          onClick={controls.addRow}
        >
          {own.addAddress}
        </Button>
      </fieldset>
      <p role="status" className="text-secondary text-text-muted tabular-nums">
        {summary}
      </p>
      <p className="text-secondary text-text-muted">{own.help}</p>
    </form>
  );
}
// J11's form (J11 §4 item 7): the name, the kind in V1, the members kept or removed, new rows, the summary line and the help line.

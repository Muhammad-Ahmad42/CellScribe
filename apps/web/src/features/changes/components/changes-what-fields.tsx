import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { ChangesRegister } from "../hooks/use-changes-register";
import type { ChangesWords } from "../lib/changes-words";
import { ChangesCellPicker } from "./changes-cell-picker";

type ChangesWhatFieldsProps = {
  register: ChangesRegister;
  words: ChangesWords;
  errorOf: (field: "summary" | "cells") => string | undefined;
};

export function ChangesWhatFields({
  register,
  words,
  errorOf,
}: ChangesWhatFieldsProps) {
  const { api, send, search } = register;
  const { form } = words;
  return (
    <>
      <Field
        label={form.summary}
        help={form.summaryHelp}
        error={errorOf("summary")}
      >
        {(control) => (
          <Input
            {...control}
            name="summary"
            placeholder={form.summaryPlaceholder}
            value={api.values.summary}
            readOnly={send.busy}
            onChange={(event) => api.set("summary", event.target.value)}
          />
        )}
      </Field>
      <Field label={form.cells} help={form.cellsHelp} error={errorOf("cells")}>
        {(control) => (
          <ChangesCellPicker
            control={control}
            value={api.values.cells}
            search={search}
            disabled={send.busy}
            words={words}
            onChange={(next) => api.set("cells", next)}
            onSay={register.say}
          />
        )}
      </Field>
    </>
  );
}
// D9's "What changed" and "Cells" (D9 §4, §8): the summary and the CellPicker, each with its help or its error.

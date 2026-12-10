import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fillTemplate } from "@/lib/format";

import type { ChangesRegister } from "../hooks/use-changes-register";
import type { ChangesWords } from "../lib/changes-words";

type ChangesWhenFieldsProps = {
  register: ChangesRegister;
  words: ChangesWords;
  errorOf: (field: "date" | "time" | "window") => string | undefined;
};

export function ChangesWhenFields({
  register,
  words,
  errorOf,
}: ChangesWhenFieldsProps) {
  const { api, send, zone } = register;
  const { form } = words;
  const when = fillTemplate(form.whenHelp, { zone });
  return (
    <div className="grid grid-cols-1 items-start gap-4 tablet:grid-cols-3">
      <Field label={form.date} help={when} error={errorOf("date")}>
        {(control) => (
          <Input
            {...control}
            name="date"
            type="date"
            value={api.values.date}
            readOnly={send.busy}
            onChange={(event) => api.set("date", event.target.value)}
          />
        )}
      </Field>
      <Field label={form.time} help={when} error={errorOf("time")}>
        {(control) => (
          <Input
            {...control}
            name="time"
            type="time"
            value={api.values.time}
            readOnly={send.busy}
            onChange={(event) => api.set("time", event.target.value)}
          />
        )}
      </Field>
      <Field
        label={form.window}
        help={form.windowHelp}
        error={errorOf("window")}
      >
        {(control) => (
          <span className="flex items-center gap-2">
            <Input
              {...control}
              name="window"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              value={api.values.window}
              readOnly={send.busy}
              onChange={(event) => api.set("window", event.target.value)}
            />
            <span className="text-secondary text-text-muted">
              {form.windowSuffix}
            </span>
          </span>
        )}
      </Field>
    </div>
  );
}
// D9's date, time and window (D9 §4, §8): one row that wraps, the native date and time inputs, the zone named in their help.

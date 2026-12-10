"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ReadView } from "@/lib/reads";

import type { SchedulesWords } from "../lib/schedules-words";
import type { ScheduleSource } from "../schemas/schedules-schema";
import { NewReportFieldset } from "./new-report-fieldset";

type SchedulesWaitFieldsProps = {
  chosen: string[];
  minutes: string;
  error: string | undefined;
  busy: boolean;
  sources: ReadView<ScheduleSource[]>;
  words: SchedulesWords;
  onChosen: (ids: string[]) => void;
  onMinutes: (minutes: string) => void;
};

export function SchedulesWaitFields(props: SchedulesWaitFieldsProps) {
  const { chosen, minutes, error, busy, sources, words } = props;
  const { form } = words;
  const failed = sources.resource.status === "error";
  const toggle = (id: string) =>
    props.onChosen(
      chosen.includes(id)
        ? chosen.filter((each) => each !== id)
        : [...chosen, id],
    );
  return (
    <NewReportFieldset legend={form.wait} field="waitSources">
      {(sources.resource.data ?? []).map((source) => (
        <Checkbox
          key={source.id}
          label={source.name}
          checked={chosen.includes(source.id)}
          onChange={() => !busy && toggle(source.id)}
        />
      ))}
      {failed ? (
        <span className="flex flex-wrap items-center gap-2 text-meta text-text-muted">
          {form.sourcesFailed}
          <Button kind="tertiary" size="sm" onClick={sources.retry}>
            {words.retry}
          </Button>
        </span>
      ) : null}
      <Field
        data-field="waitMinutes"
        label={form.waitMinutes}
        help={form.waitHelp}
        error={error}
      >
        {(control) => (
          <Input
            {...control}
            type="number"
            inputMode="numeric"
            min={0}
            max={360}
            value={minutes}
            readOnly={busy}
            onChange={(event) => props.onMinutes(event.target.value)}
          />
        )}
      </Field>
    </NewReportFieldset>
  );
}
// J12's "Wait for files" (ADR 0010): every source as a checkbox, as J7-Q10 is open, and how many minutes the report waits, 0 to 360.

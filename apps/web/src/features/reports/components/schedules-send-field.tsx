"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReadView } from "@/lib/reads";

import type { SchedulesWords } from "../lib/schedules-words";
import type { RecipientListPage } from "../schemas/choices-schema";

type SchedulesSendFieldProps = {
  value: string;
  error: string | undefined;
  busy: boolean;
  lists: ReadView<RecipientListPage>;
  canOpenLists: boolean;
  words: SchedulesWords;
  onChange: (id: string) => void;
  onOpenLists: () => void;
};

export function SchedulesSendField(props: SchedulesSendFieldProps) {
  const { value, error, busy, lists, words } = props;
  const { resource } = lists;
  const loading = resource.status === "idle" || resource.status === "loading";
  const failed = resource.status === "error";
  const usable = (resource.data?.data ?? []).filter(
    (each) => each.audience === "internal" && each.status === "approved",
  );
  const note =
    resource.status === "empty" || (resource.data && usable.length === 0)
      ? words.shared.sends.empty
      : failed
        ? words.form.listsFailed
        : null;
  return (
    <div
      data-field="listId"
      aria-busy={loading || undefined}
      className="flex flex-col gap-1"
    >
      {loading ? (
        <Skeleton className="h-control" />
      ) : (
        <Field
          label={words.form.sendsTo}
          help={words.form.sendsHelp}
          error={error}
        >
          {(control) => (
            <Select
              {...control}
              below
              placeholder={words.form.chooseList}
              options={usable.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={value || undefined}
              onValueChange={(id) => !busy && props.onChange(id)}
            />
          )}
        </Field>
      )}
      {note ? <span className="text-meta text-text-muted">{note}</span> : null}
      <div className="flex flex-wrap gap-2">
        {failed ? (
          <Button kind="tertiary" size="sm" onClick={lists.retry}>
            {words.retry}
          </Button>
        ) : null}
        {props.canOpenLists ? (
          <Button kind="tertiary" size="sm" onClick={props.onOpenLists}>
            {words.shared.sends.open}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
// J12's "Sends to" (J12 §4, §8): approved internal lists only, its help, why there are none, Retry, and the way to Recipient lists.

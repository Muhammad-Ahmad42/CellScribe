"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReadView } from "@/lib/reads";

import type { RecipientListPage } from "../schemas/choices-schema";
import { errorOf, type FieldsProps } from "./new-report-fields";

const NONE = "none";

type SendFieldsProps = FieldsProps & {
  lists: ReadView<RecipientListPage>;
  canOpenLists: boolean;
  onOpenLists: () => void;
};

export function SendFields(props: SendFieldsProps) {
  const { values, errors, busy, words, lists, canOpenLists, set } = props;
  const text = words.sends;
  const { resource } = lists;
  const loading = resource.status === "idle" || resource.status === "loading";
  const failed = resource.status === "error";
  const options = [
    { value: NONE, label: text.none },
    ...(resource.data?.data ?? []).map(({ id, name }) => ({
      value: id,
      label: name,
    })),
  ];
  const open = canOpenLists ? (
    <Button kind="tertiary" size="sm" onClick={props.onOpenLists}>
      {text.open}
    </Button>
  ) : null;
  const note =
    resource.status === "empty" ? text.empty : failed ? text.failed : null;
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
          label={text.label}
          help={text.help}
          error={errorOf(errors, "listId")}
        >
          {(control) => (
            <Select
              {...control}
              below
              options={options}
              value={values.listId || NONE}
              onValueChange={(id) =>
                !busy && set("listId", id === NONE ? "" : id)
              }
            />
          )}
        </Field>
      )}
      {note ? <span className="text-meta text-text-muted">{note}</span> : null}
      <div className="flex flex-wrap gap-2">
        {failed ? (
          <Button kind="tertiary" size="sm" onClick={lists.retry}>
            {text.retry}
          </Button>
        ) : null}
        {open}
      </div>
    </div>
  );
}
// O10's "Sends to" (O10 §4, §8): the approved internal lists, its help, why there are none, and the way to Recipient lists.

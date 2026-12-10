"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { ReadView } from "@/lib/reads";

import { groupOptions } from "../lib/start-options";
import type { StartWords } from "../lib/start-words";
import type { StartValues } from "../schemas/start-analysis-schema";
import type { GroupPage } from "../schemas/start-reads-schema";
import { CellNamesField } from "./cell-names-field";
import { StartFieldset } from "./start-fieldset";
import { StartRadio } from "./start-radio";

type CellsFieldsetProps = {
  values: StartValues;
  groups: ReadView<GroupPage>;
  errors: { groupId?: string; cellNames?: string };
  busy: boolean;
  words: StartWords["cells"];
  onSet: <K extends "cells" | "groupId" | "cellNames">(
    field: K,
    value: StartValues[K],
  ) => void;
};

function groupReason(
  { resource }: ReadView<GroupPage>,
  words: StartWords["cells"],
) {
  if (resource.status === "error") return words.groupsFailed;
  return resource.status === "empty" ? words.noGroups : null;
}

export function CellsFieldset(props: CellsFieldsetProps) {
  const { values, groups, errors, busy, words, onSet } = props;
  const choose = (cells: StartValues["cells"]) => onSet("cells", cells);
  const shared = { name: "cells", busy, onChoose: choose } as const;
  const failed = groups.resource.status === "error";
  return (
    <StartFieldset legend={words.legend} field="cells">
      <StartRadio
        {...shared}
        value="all"
        label={words.all}
        checked={values.cells === "all"}
      />
      <StartRadio
        {...shared}
        value="group"
        label={words.group}
        checked={values.cells === "group"}
        reason={groupReason(groups, words)}
        extra={
          failed ? (
            <Button kind="tertiary" size="sm" onClick={groups.retry}>
              {words.retry}
            </Button>
          ) : null
        }
      />
      {values.cells === "group" ? (
        <Field
          data-field="groupId"
          label={words.groupLabel}
          error={errors.groupId}
        >
          {(control) => (
            <Select
              {...control}
              below
              options={groupOptions(groups.resource.data, words)}
              placeholder={words.groupPlaceholder}
              value={values.groupId || undefined}
              onValueChange={(id) => !busy && onSet("groupId", id)}
            />
          )}
        </Field>
      ) : null}
      <StartRadio
        {...shared}
        value="list"
        label={words.list}
        checked={values.cells === "list"}
      />
      {values.cells === "list" ? (
        <CellNamesField
          value={values.cellNames}
          error={errors.cellNames}
          busy={busy}
          words={words}
          onChange={(names) => onSet("cellNames", names)}
        />
      ) : null}
    </StartFieldset>
  );
}
// E2's Cells group (E2 §4, §8): all cells, a group with its Select or why it is unavailable, or chosen cells typed by name.

"use client";

import { useFilterList } from "../hooks/use-filter-lists";
import type { ListFieldProps } from "./filters-field-band";
import { FiltersCheckList } from "./filters-check-list";
import { FiltersListState } from "./filters-list-state";
import { FiltersSet } from "./filters-set";

export function FiltersFieldCause(props: ListFieldProps) {
  const { workspaceId, words, value, onChange } = props;
  const { resource, retry } = useFilterList(workspaceId, "causes");
  return (
    <FiltersSet legend={words.own.cause} name="cause">
      <FiltersListState
        list="causes"
        resource={resource}
        shape="rows"
        words={words}
        onRetry={retry}
      >
        {(causes) =>
          causes.data.map((family) => (
            <div key={family.code} className="flex flex-col gap-1 pt-2">
              <span className="text-label text-text-muted">{family.name}</span>
              <FiltersCheckList
                stacked
                options={family.causes.map((cause) => ({
                  value: cause.code,
                  label: cause.name,
                }))}
                value={value}
                onChange={onChange}
              />
            </div>
          ))
        }
      </FiltersListState>
    </FiltersSet>
  );
}
// O15's Likely cause field (O15 §4): per family a Mist heading over its causes as checkboxes, with the list's states.

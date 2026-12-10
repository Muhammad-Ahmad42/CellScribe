"use client";

import { useFilterList } from "../hooks/use-filter-lists";
import type { FiltersWords } from "../lib/filters-words";
import { FiltersCheckList } from "./filters-check-list";
import { FiltersListState } from "./filters-list-state";
import { FiltersSet } from "./filters-set";

export type ListFieldProps = {
  workspaceId: string;
  words: FiltersWords;
  value: string[];
  onChange: (next: string[]) => void;
};

export function FiltersFieldBand(props: ListFieldProps) {
  const { workspaceId, words, value, onChange } = props;
  const { resource, retry } = useFilterList(workspaceId, "bands");
  return (
    <FiltersSet legend={words.own.band} name="band">
      <FiltersListState
        list="bands"
        resource={resource}
        shape="rows"
        words={words}
        onRetry={retry}
      >
        {(bands) => (
          <FiltersCheckList
            options={bands.data.map((band) => ({ value: band, label: band }))}
            value={value}
            onChange={onChange}
          />
        )}
      </FiltersListState>
    </FiltersSet>
  );
}
// O15's Band field (O15 §4): one checkbox per band of the workspace, in a row that wraps, with its list's states.

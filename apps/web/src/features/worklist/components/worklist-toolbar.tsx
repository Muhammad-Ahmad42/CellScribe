"use client";

import { FilterSlot } from "@/components/ui/filter-slot";
import { Chip } from "@/components/ui/chip";
import { SegmentedControl } from "@/components/ui/segmented-control";

import { fillWords } from "../lib/format-figures";
import type { FiltersWords } from "../lib/filters-words";
import type { WorklistPage } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import type { Density } from "../store/worklist-view-store";
import { IssueFilters } from "./filters-chips";
import { WorklistSearch } from "./worklist-search";

type WorklistToolbarProps = {
  workspaceId: string;
  page: WorklistPage | null;
  q: string | null;
  density: Density;
  words: WorklistPageWords;
  filterWords: FiltersWords;
  onSearch: (text: string) => void;
  onDensity: (density: Density) => void;
  onClearSignature: () => void;
};

export function WorklistToolbar(props: WorklistToolbarProps) {
  const { page, words, density } = props;
  const { own } = words;
  const signature = page?.signature;
  const leading = signature ? (
    <Chip
      active
      removeLabel={own.removeSignature}
      onRemove={props.onClearSignature}
    >
      {fillWords(own.signatureChip, signature)}
    </Chip>
  ) : null;
  return (
    <IssueFilters
      workspaceId={props.workspaceId}
      page="worklist"
      day={page?.day ?? null}
      words={props.filterWords}
      ignored={page?.ignored_filters ?? []}
      leading={
        <>
          <WorklistSearch
            value={props.q ?? ""}
            label={own.search}
            onSearch={props.onSearch}
          />
          {leading ? <FilterSlot>{leading}</FilterSlot> : null}
        </>
      }
      trailing={
        <FilterSlot className="max-tablet:hidden">
          <SegmentedControl
            aria-label={own.rowHeight}
            value={density}
            onChange={(next) =>
              props.onDensity(next === "compact" ? "compact" : "comfortable")
            }
            options={[
              { value: "comfortable", label: own.comfortable },
              { value: "compact", label: own.compact },
            ]}
          />
        </FilterSlot>
      }
    />
  );
}
// D2's toolbar (D2 §4, §10): "Find a cell", the signature and O15's chips with "Add filter", and the row height, wrapping as it narrows.

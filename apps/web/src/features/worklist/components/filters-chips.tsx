"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { severityValues } from "@cellscribe/contracts";
import { type ComponentProps, createElement, type ReactNode } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { Banner } from "@/components/ui/banner";
import { FilterSelect } from "@/components/ui/filter-select";
import { infoGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { createChunk } from "@/lib/chunks";

import { useFilterChips } from "../hooks/use-filter-chips";
import type { FilterPage } from "../lib/filter-chips";
import type { FiltersWords } from "../lib/filters-words";
import type { IgnoredFilter } from "../lib/worklist-page-types";
import { PERIODS } from "../schemas/issue-filters-schema";
import { FiltersAddChip } from "./filters-add-chip";
import { FiltersDropdownMulti } from "./filters-dropdown-multi";
import { FiltersDropdownSelect } from "./filters-dropdown-select";
import type { FiltersDrawer } from "./filters-drawer";

const drawer = createChunk<ComponentProps<typeof FiltersDrawer>>(
  async () => (await import("./filters-drawer")).FiltersDrawer,
);

export type IssueFiltersProps = {
  workspaceId: string;
  page: FilterPage;
  day: string | null;
  words: FiltersWords;
  ignored?: readonly IgnoredFilter[];
  allowed?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
};

const isSeverity = (value: string): value is (typeof severityValues)[number] =>
  severityValues.some((each) => each === value);

export function IssueFilters(props: IssueFiltersProps) {
  const {
    workspaceId,
    page,
    day,
    words,
    ignored = [],
    leading,
    trailing,
  } = props;
  const state = useFilterChips(words, ignored);
  const view = useOpenedPart(drawer, {
    open: state.open,
    failed: words.own.openFailed,
    onFailed: state.close,
  });
  const { filters } = state;
  const lists = { workspaceId, words };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {ignored.length ? (
        <Banner tone="info" compact icon={infoGlyph}>
          {words.own.unknown}
        </Banner>
      ) : null}
      <FilterBar>
        {leading}
        {page === "worklist" ? (
          <FiltersDropdownSelect
            {...lists}
            list="groups"
            value={filters.group}
            onChange={(group) => state.change({ group })}
          />
        ) : null}
        <FiltersDropdownMulti
          {...lists}
          which="bands"
          values={filters.band}
          onToggle={(v) => state.toggle("band", v)}
        />
        <FiltersDropdownMulti
          {...lists}
          which="severity"
          values={filters.severity}
          onToggle={(v) => isSeverity(v) && state.toggleSeverity(v)}
        />
        <FiltersDropdownSelect
          {...lists}
          list="kpis"
          value={filters.kpi}
          onChange={(kpi) => state.change({ kpi })}
        />
        <FiltersDropdownMulti
          {...lists}
          which="causes"
          values={filters.cause}
          onToggle={(v) => state.toggle("cause", v)}
        />
        {page === "network" ? (
          <FilterSelect
            label={words.own.period}
            options={PERIODS.map((value) => ({
              value,
              label: words.own.periods[value],
            }))}
            value={filters.period}
            onValueChange={(next) =>
              PERIODS.forEach((p) => p === next && state.change({ period: p }))
            }
          />
        ) : null}
        <FiltersAddChip
          label={words.own.addFilter}
          allowed={props.allowed ?? true}
          onOpen={state.openDrawer}
        />
        {trailing}
      </FilterBar>
      <VisuallyHidden role="status">{state.said}</VisuallyHidden>
      {view && state.open
        ? createElement(view, {
            workspaceId,
            page,
            day,
            words,
            filters,
            focus: null,
            onApply: state.apply,
            onClose: state.close,
          })
        : null}
    </div>
  );
}
// O15 in the opener's toolbar (O15 §4.1, P257): labelled dropdowns for each filter, "Add filter" for the drawer, the unknown-value banner.

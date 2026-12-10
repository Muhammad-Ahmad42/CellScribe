"use client";

import { type Control, Controller } from "react-hook-form";

import type { FilterPage } from "../lib/filter-chips";
import type { FiltersWords } from "../lib/filters-words";
import type { IssueFiltersDraft } from "../schemas/issue-filters-schema";
import { FiltersFieldBand } from "./filters-field-band";
import { FiltersFieldCause } from "./filters-field-cause";
import { FiltersFieldPeriod } from "./filters-field-period";
import { FiltersFieldSelect } from "./filters-field-select";
import { FiltersFieldSeverity } from "./filters-field-severity";

type FiltersFieldsProps = {
  workspaceId: string;
  page: FilterPage;
  day: string | null;
  words: FiltersWords;
  control: Control<IssueFiltersDraft>;
};

export function FiltersFields(props: FiltersFieldsProps) {
  const { workspaceId, page, day, words, control } = props;
  const lists = { workspaceId, words };
  return (
    <>
      {page === "worklist" ? (
        <Controller
          control={control}
          name="group"
          render={({ field }) => (
            <FiltersFieldSelect
              {...lists}
              list="groups"
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      ) : null}
      <Controller
        control={control}
        name="band"
        render={({ field }) => (
          <FiltersFieldBand
            {...lists}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="severity"
        render={({ field }) => (
          <FiltersFieldSeverity
            words={words}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="kpi"
        render={({ field }) => (
          <FiltersFieldSelect
            {...lists}
            list="kpis"
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="cause"
        render={({ field }) => (
          <FiltersFieldCause
            {...lists}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {page === "network" ? (
        <Controller
          control={control}
          name="period"
          render={({ field }) => (
            <FiltersFieldPeriod
              words={words}
              day={day}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      ) : null}
    </>
  );
}
// O15's fields for each page (O15 §3): D2 without the period, D6 without the group, each held in React Hook Form's draft.

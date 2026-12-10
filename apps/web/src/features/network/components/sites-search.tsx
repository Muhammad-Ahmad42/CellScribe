"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { displayName, pluralTemplate } from "@/lib/format";

import type { SitesQueryView } from "../hooks/use-sites-query";
import type { SitesWords } from "../lib/sites-words";
import { type Group, RATS } from "../schemas/sites-schema";
import { SitesSearchField } from "./sites-search-field";

const ALL = "all";

type SitesSearchProps = {
  words: SitesWords;
  query: SitesQueryView;
  groups: readonly Group[];
  counts: { cells: number; sites: number } | null;
};

const optionsOf = (
  groups: readonly Group[],
  kind: Group["kind"],
  all: string,
) => [
  { value: ALL, label: all },
  ...groups
    .filter((group) => group.kind === kind)
    .map((group) => ({ value: group.id, label: displayName(group.name) })),
];

const chosen = (value: string) => (value === ALL ? null : value);

export function SitesSearch({
  words,
  query,
  groups,
  counts,
}: SitesSearchProps) {
  const { search } = words;
  const rats = [
    { value: ALL, label: search.all },
    ...RATS.map((rat) => ({ value: rat, label: words.rat[rat] })),
  ];
  const select = "min-w-0 max-tablet:w-full";
  const line = counts
    ? [
        pluralTemplate(
          { one: search.cellsOne, other: search.cellsOther },
          counts.cells,
        ),
        pluralTemplate(
          { one: search.sitesOne, other: search.sitesOther },
          counts.sites,
        ),
      ].join(words.values.separator)
    : null;
  return (
    <div role="search" className="flex flex-wrap items-end gap-x-3 gap-y-2">
      <SitesSearchField
        words={words}
        value={query.view.q}
        onSearch={query.search}
      />
      <Field label={search.rat} className={select}>
        {(control) => (
          <Select
            {...control}
            options={rats}
            value={query.view.rat ?? ALL}
            onValueChange={(value) =>
              query.chooseRat(RATS.find((rat) => rat === value) ?? null)
            }
          />
        )}
      </Field>
      <Field label={search.region} className={select}>
        {(control) => (
          <Select
            {...control}
            options={optionsOf(groups, "region", search.all)}
            value={query.view.region ?? ALL}
            onValueChange={(value) => query.chooseRegion(chosen(value))}
          />
        )}
      </Field>
      <Field label={search.cluster} className={select}>
        {(control) => (
          <Select
            {...control}
            options={optionsOf(groups, "cluster", search.all)}
            value={query.view.cluster ?? ALL}
            onValueChange={(value) => query.chooseCluster(chosen(value))}
          />
        )}
      </Field>
      {line ? (
        <span className="ms-auto pb-2 text-secondary text-text-muted tabular-nums max-tablet:ms-0">
          {line}
        </span>
      ) : null}
    </div>
  );
}
// J9's search row (J9 §4.5): the search landmark with its field, Technology, Region and Cluster, and "{count} cells · {sites} sites".

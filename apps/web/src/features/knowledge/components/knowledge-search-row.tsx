"use client";

import { FilterSlot } from "@/components/ui/filter-slot";
import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSelect } from "@/components/ui/filter-select";
import { pluralTemplate } from "@/lib/format";

import type { KnowledgeQuery } from "../hooks/use-knowledge-query";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KNOWLEDGE_KINDS } from "../schemas/knowledge-schema";
import { KnowledgeSearchField } from "./knowledge-search-field";

type KnowledgeSearchRowProps = {
  words: KnowledgeWords;
  query: KnowledgeQuery;
  total: number | null;
};

export function KnowledgeSearchRow({
  words,
  query,
  total,
}: KnowledgeSearchRowProps) {
  const { search } = words;
  const options = [
    { value: "all", label: search.all },
    ...KNOWLEDGE_KINDS.map((value) => ({
      value,
      label: words.filters[value],
    })),
  ];
  return (
    <FilterBar role="search" aria-label={search.region}>
      <KnowledgeSearchField
        value={query.q}
        label={search.label}
        placeholder={search.placeholder}
        onSearch={query.search}
      />
      <FilterSelect
        label={search.kindLabel}
        options={options}
        value={query.kind ?? "all"}
        onValueChange={(value) => query.chooseKind(value)}
      />
      {total === null ? null : (
        <FilterSlot className="text-secondary text-text-muted tabular-nums">
          {pluralTemplate(search.count, total)}
        </FilterSlot>
      )}
    </FilterBar>
  );
}
// D12's search row (D12 §4): the search field, the Kind dropdown (P257) and the Mist count of documents.

"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSlot } from "@/components/ui/filter-slot";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { displayName, fillTemplate } from "@/lib/format";

import type { AuditQueryView } from "../hooks/use-audit-query";
import { WHO_VALUES } from "../lib/audit-kinds";
import type { AuditWords } from "../lib/audit-words";
import { AuditKindChips } from "./audit-kind-chips";

type AuditFiltersProps = {
  words: AuditWords;
  query: AuditQueryView;
  actorLabel: string | null;
};

const DAY_FIELD = "min-w-0 grow basis-0";

export function AuditFilters({ words, query, actorLabel }: AuditFiltersProps) {
  const { view, filtered } = query;
  const copy = words.events;
  const label = actorLabel ? displayName(actorLabel) : copy.onlyFallback;
  const options = WHO_VALUES.map((value) => ({
    value,
    label: words.whoOptions[value],
  }));
  return (
    <FilterBar>
      <AuditKindChips
        words={words}
        kind={view.kind}
        onKind={query.chooseKind}
      />
      {view.only ? (
        <FilterSlot>
          <Chip
            active
            onRemove={query.removeOnly}
            removeLabel={fillTemplate(copy.removeOnly, { label })}
          >
            {fillTemplate(copy.only, { label })}
          </Chip>
        </FilterSlot>
      ) : null}
      <Field label={copy.who} className="max-tablet:w-full">
        {(control) => (
          <Select
            {...control}
            options={options}
            value={view.who}
            onValueChange={query.chooseWho}
          />
        )}
      </Field>
      <span className="flex gap-3 max-tablet:w-full">
        <Field label={copy.from} className={DAY_FIELD}>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={view.since ?? ""}
              max={view.until ?? undefined}
              onChange={(event) => query.chooseSince(event.target.value)}
            />
          )}
        </Field>
        <Field label={copy.to} className={DAY_FIELD}>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={view.until ?? ""}
              min={view.since ?? undefined}
              onChange={(event) => query.chooseUntil(event.target.value)}
            />
          )}
        </Field>
      </span>
      {filtered ? (
        <Button kind="tertiary" onClick={query.clear}>
          {copy.clear}
        </Button>
      ) : null}
    </FilterBar>
  );
}
// J14's filters row (J14 §4.2): kind chips, the "Only {label}" chip, "Who", "From" and "To", and "Clear the filters" while any is set.

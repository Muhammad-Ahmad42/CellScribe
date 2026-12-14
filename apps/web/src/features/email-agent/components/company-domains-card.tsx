"use client";

import { useState } from "react";
import { type Control, type FieldErrors, useController } from "react-hook-form";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import {
  domainProblem,
  type DomainProblem,
  normaliseDomain,
} from "../lib/domain-rules";
import type { AgentFormValues } from "../schemas/agent-settings-schema";
import { DomainAddRow } from "./domain-add-row";
import { DomainItem } from "./domain-item";
import { SettingsCard } from "./settings-card";

type CompanyDomainsCardProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  errors: FieldErrors<AgentFormValues>["domains"];
  allowed: boolean;
  reasonId?: string;
  onEdited: () => void;
};

const CODES = [
  "domainInvalid",
  "domainTwice",
  "domainLimit",
  "domainRefused",
] as const;

export function CompanyDomainsCard(props: CompanyDomainsCardProps) {
  const { words, control, errors, allowed, reasonId, onEdited } = props;
  const { field } = useController({ control, name: "domains" });
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<DomainProblem | null>(null);
  const domains = field.value;
  const textOf = (code: string | undefined) =>
    CODES.find((each) => each === code)
      ? words[code as (typeof CODES)[number]]
      : undefined;
  const add = () => {
    const domain = normaliseDomain(draft);
    const found = domainProblem(domains, domain);
    setProblem(found);
    if (found) return;
    field.onChange([...domains, domain]);
    onEdited();
    setDraft("");
  };
  const remove = (index: number) => {
    field.onChange(domains.filter((_, each) => each !== index));
    onEdited();
  };
  return (
    <SettingsCard title={words.domainsTitle} line={words.domainsLine}>
      {domains.length ? (
        <ul
          aria-label={words.domainsListLabel}
          className="flex flex-wrap items-start gap-2"
        >
          {domains.map((domain, index) => (
            <DomainItem
              key={domain}
              domain={domain}
              words={words}
              error={textOf(errors?.[index]?.message)}
              allowed={allowed}
              reasonId={reasonId}
              onRemove={() => remove(index)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-meta text-text-muted">{words.domainsEmpty}</p>
      )}
      <DomainAddRow
        words={words}
        value={draft}
        error={problem ? words[problem] : undefined}
        allowed={allowed}
        reasonId={reasonId}
        onChange={(text) => {
          setDraft(text);
          setProblem(null);
        }}
        onAdd={add}
      />
    </SettingsCard>
  );
}
// J10's Company domains card (J10 §4, §8): the list as removable rows, the add row, a refused entry's error on its own row.

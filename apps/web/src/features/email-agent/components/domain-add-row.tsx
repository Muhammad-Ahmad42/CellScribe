"use client";

import type { KeyboardEvent } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { AgentSettingsWords } from "../lib/agent-settings-words";

type DomainAddRowProps = {
  words: AgentSettingsWords["agent"];
  value: string;
  error?: string;
  allowed: boolean;
  reasonId?: string;
  onChange: (value: string) => void;
  onAdd: () => void;
};

export function DomainAddRow(props: DomainAddRowProps) {
  const { words, value, error, allowed, reasonId, onChange, onAdd } = props;
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (allowed) onAdd();
  };
  return (
    <div className="flex flex-wrap items-start gap-4 max-tablet:flex-col max-tablet:items-stretch">
      <Field label={words.domainLabel} error={error} className="min-w-0 flex-1">
        {(control) => (
          <Input
            {...control}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={words.domainPlaceholder}
            autoComplete="off"
            spellCheck={false}
            readOnly={!allowed}
            aria-describedby={
              [control["aria-describedby"], reasonId]
                .filter(Boolean)
                .join(" ") || undefined
            }
          />
        )}
      </Field>
      <div className="flex flex-col gap-field">
        <span
          aria-hidden="true"
          className="invisible text-label max-tablet:hidden"
        >
          {words.domainLabel}
        </span>
        <ActionButton
          type="button"
          allowed={allowed}
          aria-describedby={reasonId}
          onClick={onAdd}
        >
          {words.domainAdd}
        </ActionButton>
      </div>
    </div>
  );
}
// J10's add domain row (J10 §4, §8): the Domain field and Add domain; Enter adds too and never saves the form.

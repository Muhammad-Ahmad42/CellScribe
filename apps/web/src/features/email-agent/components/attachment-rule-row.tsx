"use client";

import { type Control, useController } from "react-hook-form";

import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { fillTemplate } from "@/lib/format";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import {
  type FileRule,
  type FileRuleValues,
  megabytes,
  SIZE_OPTIONS,
} from "../schemas/file-rules-schema";

type AttachmentRuleRowProps = {
  words: AgentSettingsWords["files"];
  control: Control<FileRuleValues>;
  rule: FileRule;
  index: number;
  allowed: boolean;
  reasonId?: string;
};

export function AttachmentRuleRow(props: AttachmentRuleRowProps) {
  const { words, control, rule, index, allowed, reasonId } = props;
  const on = useController({ control, name: `rules.${index}.allowed` }).field;
  const size = useController({ control, name: `rules.${index}.size` }).field;
  const options = SIZE_OPTIONS.map((bytes) => ({
    value: String(bytes),
    label: fillTemplate(words.sizeOption, { mb: megabytes(bytes) }),
  }));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3 first:border-t-0">
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="font-medium">{rule.label}</span>
        <span className="text-meta text-text-muted">{rule.extension}</span>
      </span>
      <span className="flex items-center gap-3 max-tablet:w-full max-tablet:justify-between">
        <Switch
          checked={on.value}
          aria-label={fillTemplate(words.allowedFor, { type: rule.label })}
          aria-describedby={reasonId}
          aria-disabled={!allowed || undefined}
          onCheckedChange={(next) => (allowed ? on.onChange(next) : undefined)}
          className="aria-disabled:cursor-not-allowed"
        />
        <label htmlFor={`size-${rule.media_type}`} className="sr-only">
          {fillTemplate(words.sizeFor, { type: rule.label })}
        </label>
        <Select
          id={`size-${rule.media_type}`}
          options={options}
          value={size.value}
          onValueChange={size.onChange}
          disabled={!allowed}
          className="tabular-nums"
        />
      </span>
    </div>
  );
}
// One attachment type (J10 §4, §8): its name and extension, its Allowed Switch and its Largest file Select, each named with the type.

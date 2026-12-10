"use client";

import { useId } from "react";
import { type Control, useController } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { AgentFormValues } from "../schemas/agent-settings-schema";
import { SettingsCard } from "./settings-card";

type AgentLevelCardProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  allowed: boolean;
  reasonId?: string;
};

const LEVELS = ["observe", "advise"] as const;

export function AgentLevelCard(props: AgentLevelCardProps) {
  const { words, control, allowed, reasonId } = props;
  const id = useId();
  const { field } = useController({ control, name: "autonomy" });
  return (
    <SettingsCard title={words.levelTitle} line={words.levelLine}>
      <div
        role="radiogroup"
        aria-label={words.levelTitle}
        className="flex flex-col gap-3"
      >
        {LEVELS.map((level) => (
          <Checkbox
            key={level}
            type="radio"
            align="start"
            name={field.name}
            value={level}
            checked={field.value === level}
            aria-disabled={!allowed || undefined}
            aria-labelledby={`${id}-${level}`}
            aria-describedby={[`${id}-${level}-line`, reasonId]
              .filter(Boolean)
              .join(" ")}
            onChange={() => (allowed ? field.onChange(level) : undefined)}
            label={
              <span className="flex flex-col gap-stack-text">
                <span id={`${id}-${level}`} className="font-medium">
                  {words[level]}
                </span>
                <span
                  id={`${id}-${level}-line`}
                  className="text-meta text-text-muted"
                >
                  {words[`${level}Line`]}
                </span>
              </span>
            }
          />
        ))}
      </div>
    </SettingsCard>
  );
}
// J10's Agent level card (J10 §4, §8): Observe and Advise as radio rows, each named by its word and described by its line.

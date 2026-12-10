"use client";

import { type Control, useController } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { fillTemplate } from "@/lib/format";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import {
  type AgentFormValues,
  FLOOR_STEPS,
} from "../schemas/agent-settings-schema";
import { SettingsCard } from "./settings-card";

type ConfidenceCardProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  allowed: boolean;
};

export function ConfidenceCard({
  words,
  control,
  allowed,
}: ConfidenceCardProps) {
  const { field } = useController({ control, name: "floor" });
  const options = FLOOR_STEPS.map((pct) => ({
    value: String(pct),
    label: fillTemplate(words.floorOption, { pct }),
  }));
  return (
    <SettingsCard title={words.askTitle}>
      <div className="grid grid-fit-summary-grid gap-4">
        <Field label={words.floorLabel} help={words.floorHelp}>
          {(control) => (
            <Select
              {...control}
              options={options}
              value={field.value}
              onValueChange={field.onChange}
              disabled={!allowed}
              className="tabular-nums"
            />
          )}
        </Field>
      </div>
    </SettingsCard>
  );
}
// J10's Asking the sender card (J10 §4, §8): the confidence floor from 50% to 95% in steps of 5, under its help line.

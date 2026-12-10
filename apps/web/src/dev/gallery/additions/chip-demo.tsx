"use client";

import { useState } from "react";

import { ChipChoiceGroup } from "@/components/ui/chip-choice-group";

type ChipDemoProps = {
  label: string;
  options: { value: string; label: string }[];
};

export function ChipDemo({ label, options }: ChipDemoProps) {
  const [value, setValue] = useState(options[0]?.value ?? "");
  return (
    <ChipChoiceGroup
      label={label}
      options={options}
      value={value}
      onValueChange={setValue}
    />
  );
}
// A stateful ChipChoiceGroup for the additions page, so its arrow keys can be tried.

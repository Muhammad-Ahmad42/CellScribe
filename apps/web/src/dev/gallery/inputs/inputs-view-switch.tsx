"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";

type Props = { label: string; options: { value: string; label: string }[] };

export function InputsViewSwitch({ label, options }: Props) {
  return (
    <SegmentedControl
      aria-label={label}
      className="self-start"
      value={options[0]?.value ?? ""}
      onChange={() => undefined}
      options={options}
    />
  );
}
// The Inputs board's view switch: the kit's segmented control with its first option chosen.

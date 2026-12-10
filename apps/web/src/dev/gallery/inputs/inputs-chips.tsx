"use client";

import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { plusGlyph } from "@/components/ui/icons";

type Props = { chips: { label: string; remove: string }[]; add: string };

export function InputsChips({ chips, add }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <Chip
          key={chip.label}
          active
          onRemove={() => undefined}
          removeLabel={chip.remove}
        >
          {chip.label}
        </Chip>
      ))}
      <Chip>
        <Icon glyph={plusGlyph} size="sm" />
        {add}
      </Chip>
    </div>
  );
}
// The Inputs board's active filter chips with their remove buttons and the add chip.

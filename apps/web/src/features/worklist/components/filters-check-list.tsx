import type { ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { mergeClasses } from "@/lib/styling/variants";

type Option = { value: string; label: ReactNode };

type FiltersCheckListProps = {
  options: readonly Option[];
  value: readonly string[];
  onChange: (next: string[]) => void;
  stacked?: boolean;
};

export function FiltersCheckList(props: FiltersCheckListProps) {
  const { options, value, onChange, stacked } = props;
  const toggle = (item: string, on: boolean) =>
    onChange(on ? [...value, item] : value.filter((held) => held !== item));
  return (
    <div
      className={mergeClasses(
        "flex flex-wrap gap-x-4 gap-y-2",
        stacked && "flex-col",
      )}
    >
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={option.label}
          checked={value.includes(option.value)}
          onChange={(event) => toggle(option.value, event.target.checked)}
        />
      ))}
    </div>
  );
}
// O15's checkbox lists (O15 §4): one checkbox per value, in a row that wraps or stacked, changing the draft only.

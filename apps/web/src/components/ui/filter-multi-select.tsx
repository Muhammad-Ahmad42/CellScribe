"use client";

import { Menu } from "@/components/overlays/menu";
import { mergeClasses } from "@/lib/styling/variants";

import { Field } from "./field";
import { FilterCheckItem } from "./filter-check-item";
import { type FilterOption, optionText } from "./filter-select";
import { Icon } from "./icon";
import { chevronDownGlyph } from "./icons";
import { selectStyles } from "./select-styles";

type FilterMultiSelectProps = {
  label: string;
  anyLabel: string;
  options: readonly FilterOption[];
  values: readonly string[];
  onToggle: (value: string) => void;
  className?: string;
};

function summaryOf(
  options: readonly FilterOption[],
  values: readonly string[],
  anyLabel: string,
) {
  const chosen = options.filter((option) => values.includes(option.value));
  return chosen.length
    ? chosen.map((option) => option.label).join(", ")
    : anyLabel;
}

export function FilterMultiSelect({
  label,
  anyLabel,
  options,
  values,
  onToggle,
  className,
}: FilterMultiSelectProps) {
  const summary = summaryOf(options, values, anyLabel);
  return (
    <Field label={label} className={mergeClasses("tablet:w-fit", className)}>
      {(control) => (
        <Menu
          label={label}
          trigger={
            <button
              type="button"
              {...control}
              className={selectStyles().trigger()}
            >
              <span className="min-w-0 truncate">{summary}</span>
              <Icon glyph={chevronDownGlyph} className="text-text-muted" />
            </button>
          }
        >
          {options.map((option) => (
            <FilterCheckItem
              key={option.value}
              text={optionText(option)}
              checked={values.includes(option.value)}
              onToggle={() => onToggle(option.value)}
            />
          ))}
        </Menu>
      )}
    </Field>
  );
}
// A list filter with several choices as a labelled dropdown (P257): its choices or the "any" word, and a checked list.

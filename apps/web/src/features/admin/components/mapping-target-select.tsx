"use client";

import { useId } from "react";

import { circleAlertGlyph } from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type Option = { value: string; label: string };

type MappingTargetSelectProps = {
  label: string;
  options: Option[];
  value: string;
  placeholder?: string;
  error?: string;
  readOnly: boolean;
  disabledLine?: string;
  onChange: (value: string) => void;
};

export function MappingTargetSelect(props: MappingTargetSelectProps) {
  const { label, options, value, placeholder, error, readOnly } = props;
  const id = useId();
  const lineId = `${id}-line`;
  const line = error ?? props.disabledLine;
  const chosen = options.find((option) => option.value === value);
  if (readOnly) {
    return (
      <span className="flex flex-col text-body">
        <VisuallyHidden>{label}</VisuallyHidden>
        <span>{chosen?.label ?? placeholder}</span>
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-col gap-field">
      <VisuallyHidden>
        <label htmlFor={id}>{label}</label>
      </VisuallyHidden>
      <Select
        id={id}
        below
        options={options}
        value={chosen ? value : undefined}
        placeholder={placeholder}
        disabled={props.disabledLine !== undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={line ? lineId : undefined}
        className="w-full"
        onValueChange={props.onChange}
      />
      {line ? (
        <span
          id={lineId}
          className={
            error
              ? "flex items-start gap-field-error text-meta text-critical"
              : "text-meta text-text-muted"
          }
        >
          {error ? <Icon glyph={circleAlertGlyph} /> : null}
          {line}
        </span>
      ) : null}
    </span>
  );
}
// One of J8's Selects (J8 §12): named for its row, its rule's message below it, or its value as text when the person may only read.

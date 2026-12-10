"use client";

import { type ReactNode, useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";

type NewReportChoiceProps = {
  type?: "checkbox" | "radio";
  name?: string;
  label: string;
  checked: boolean;
  busy: boolean;
  reason?: string | null;
  help?: string;
  extra?: ReactNode;
  invalid?: boolean;
  onChoose: (checked: boolean) => void;
};

export function NewReportChoice(props: NewReportChoiceProps) {
  const { type = "radio", name, label, checked, busy, reason, help } = props;
  const lineId = useId();
  const unavailable = typeof reason === "string";
  const line = unavailable ? reason : help;
  const held = unavailable || busy;
  return (
    <div className="flex flex-col gap-1">
      <Checkbox
        type={type}
        name={name}
        label={label}
        checked={checked}
        aria-disabled={unavailable || undefined}
        aria-invalid={props.invalid ? true : undefined}
        aria-describedby={line ? lineId : undefined}
        onClick={(event) => {
          if (held) event.preventDefault();
        }}
        onChange={(event) => {
          if (!held) props.onChoose(event.target.checked);
        }}
      />
      {line ? (
        <span
          id={lineId}
          className="flex flex-wrap items-center gap-2 text-meta text-text-muted"
        >
          {line}
          {props.extra}
        </span>
      ) : null}
    </div>
  );
}
// One of O10's radios or checkboxes: its label, its help line, or the reason it is unavailable, still focusable and read with it.

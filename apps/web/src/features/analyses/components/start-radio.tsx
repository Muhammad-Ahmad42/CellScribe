"use client";

import { type ReactNode, useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";

type StartRadioProps<V extends string> = {
  name: string;
  value: V;
  label: string;
  checked: boolean;
  busy: boolean;
  reason?: string | null;
  help?: string;
  extra?: ReactNode;
  onChoose: (value: V) => void;
};

export function StartRadio<V extends string>(props: StartRadioProps<V>) {
  const { name, value, label, checked, busy, reason, help, extra } = props;
  const lineId = useId();
  const unavailable = typeof reason === "string";
  const line = unavailable ? reason : help;
  const held = unavailable || busy;
  return (
    <div className="flex flex-col gap-1">
      <Checkbox
        type="radio"
        name={name}
        value={value}
        label={label}
        checked={checked}
        aria-disabled={unavailable || undefined}
        aria-describedby={line ? lineId : undefined}
        onClick={(event) => {
          if (held) event.preventDefault();
        }}
        onChange={() => {
          if (!held) props.onChoose(value);
        }}
      />
      {line ? (
        <span
          id={lineId}
          className="flex flex-wrap items-center gap-2 text-meta text-text-muted"
        >
          {line}
          {extra}
        </span>
      ) : null}
    </div>
  );
}
// One of E2's radios (E2 §4, §12): its label, its help line, or the reason it is unavailable, still focusable and read with it.

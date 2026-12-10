"use client";

import { useId } from "react";

import { Switch } from "@/components/ui/switch";

type ReviewerFirstSwitchProps = {
  label: string;
  name: string;
  help: readonly string[];
  checked: boolean;
  allowed: boolean;
  reasonId?: string;
  onChange: (next: boolean) => void;
};

export function ReviewerFirstSwitch(props: ReviewerFirstSwitchProps) {
  const { label, name, help, checked, allowed, reasonId, onChange } = props;
  const id = useId();
  const described = [...help.map((_, index) => `${id}-${index}`), reasonId];
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-stack-text">
        <span className="font-medium" aria-hidden="true">
          {label}
        </span>
        {help.map((line, index) => (
          <span
            key={line}
            id={`${id}-${index}`}
            className="text-meta text-text-muted"
          >
            {line}
          </span>
        ))}
      </div>
      <Switch
        checked={checked}
        aria-label={name}
        aria-describedby={described.filter(Boolean).join(" ")}
        aria-disabled={!allowed || undefined}
        onCheckedChange={(next) => (allowed ? onChange(next) : undefined)}
        className="aria-disabled:cursor-not-allowed"
      />
    </div>
  );
}
// A reviewer-first Switch (J10 §8, §12): its label and help lines, named with its email type, still and described when not allowed.

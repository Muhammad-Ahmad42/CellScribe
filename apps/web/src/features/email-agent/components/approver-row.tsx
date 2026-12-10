"use client";

import { useId } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { circleAlertGlyph, xGlyph } from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";

type ApproverRowProps = {
  selectId: string;
  label: string;
  removeLabel: string;
  placeholder: string;
  options: { value: string; label: string }[];
  value: string;
  error?: string;
  allowed: boolean;
  reasonId?: string;
  onChange: (value: string) => void;
  onRemove: () => void;
};

export function ApproverRow(props: ApproverRowProps) {
  const { selectId, label, error, allowed, reasonId } = props;
  const errorId = useId();
  const described = [error ? errorId : null, reasonId].filter(Boolean);
  return (
    <div className="flex flex-col gap-field">
      <div className="flex items-center gap-2">
        <label htmlFor={selectId} className="sr-only">
          {label}
        </label>
        <Select
          id={selectId}
          options={props.options}
          value={props.value || undefined}
          placeholder={props.placeholder}
          onValueChange={props.onChange}
          disabled={!allowed}
          aria-invalid={error ? true : undefined}
          aria-describedby={described.join(" ") || undefined}
          className="min-w-0 grow"
        />
        <IconButton
          icon={xGlyph}
          size="sm"
          label={props.removeLabel}
          aria-disabled={!allowed || undefined}
          aria-describedby={reasonId}
          onClick={() => (allowed ? props.onRemove() : undefined)}
        />
      </div>
      {error ? (
        <span
          id={errorId}
          className="flex items-start gap-field-error text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {error}
        </span>
      ) : null}
    </div>
  );
}
// One named person in J10 (J10 §4, §12): the Select named "Approver {n} for {type}", its remove button, and its error line.

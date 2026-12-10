"use client";

import { forwardRef, useId } from "react";

import { ChipChoiceGroup } from "@/components/ui/chip-choice-group";
import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApprovalReason } from "@/lib/approvals";

type RejectReasonGroupProps = {
  label: string;
  reasons: readonly ApprovalReason[] | null;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

const SKELETONS = [0, 1, 2, 3] as const;

export const RejectReasonGroup = forwardRef<
  HTMLDivElement,
  RejectReasonGroupProps
>(function RejectReasonGroup(props, ref) {
  const { label, reasons, value, onChange, error, disabled } = props;
  const errorId = useId();
  return (
    <div ref={ref} className="flex flex-col gap-2">
      <span aria-hidden="true" className="text-label tracking-label">
        {label}
      </span>
      {reasons ? (
        <ChipChoiceGroup
          label={label}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={disabled}
          options={reasons.map((reason) => ({
            value: reason.code,
            label: reason.chip,
          }))}
          value={value}
          onValueChange={onChange}
        />
      ) : (
        <div aria-busy="true" className="flex flex-wrap gap-2">
          {SKELETONS.map((key) => (
            <Skeleton
              key={key}
              className="h-control-sm grow basis-1/5 rounded-full"
            />
          ))}
        </div>
      )}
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
});
// O7's reasons (O7 §4, §12): the Reason label over the chips as one radio group, four chip skeletons while loading, its error below.

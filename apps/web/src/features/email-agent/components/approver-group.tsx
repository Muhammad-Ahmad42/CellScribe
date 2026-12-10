"use client";

import { Button } from "@/components/ui/button";
import { plusGlyph } from "@/components/ui/icons";

import { type GroupSetup, useApproverGroup } from "../hooks/use-approver-group";
import { ApproverRow } from "./approver-row";

type ApproverGroupProps = GroupSetup & {
  legend: string;
  defaultLine?: string;
  addLabel: string;
  allowed: boolean;
  reasonId?: string;
};

export function ApproverGroup(props: ApproverGroupProps) {
  const { allowed, reasonId } = props;
  const { fields, rowOf, add, addRef } = useApproverGroup(props);
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 border-t border-border p-0 pt-3 first:border-t-0 first:pt-0">
      <legend className="mb-3 w-full p-0">
        <span className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-medium">{props.legend}</span>
          {props.defaultLine ? (
            <span className="text-meta text-text-muted">
              {props.defaultLine}
            </span>
          ) : null}
        </span>
      </legend>
      {fields.map((field, index) => (
        <ApproverRow
          key={field.id}
          {...rowOf(index)}
          allowed={allowed}
          reasonId={reasonId}
        />
      ))}
      <Button
        ref={addRef}
        type="button"
        kind="tertiary"
        size="sm"
        icon={plusGlyph}
        className="-ms-3 self-start"
        aria-disabled={!allowed || undefined}
        aria-describedby={reasonId}
        onClick={() => (allowed ? add() : undefined)}
      >
        {props.addLabel}
      </Button>
    </fieldset>
  );
}
// One approval type in J10 (J10 §4, §12): a fieldset with its type as legend and its default line, a row per person, and Add a person.

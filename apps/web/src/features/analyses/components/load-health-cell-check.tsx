"use client";

import { useId } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { SelectBox } from "@/components/ui/select-box";

type LoadHealthCellCheckProps = {
  label: string;
  included: boolean;
  allowed: boolean;
  reason: string | null;
  onChange: (included: boolean) => void;
};

export function LoadHealthCellCheck(props: LoadHealthCellCheckProps) {
  const { label, included, allowed, reason, onChange } = props;
  const reasonId = useId();
  const box = (
    <SelectBox
      label={label}
      checked={included}
      aria-disabled={allowed ? undefined : true}
      aria-describedby={!allowed && reason ? reasonId : undefined}
      onChange={(event) => allowed && onChange(event.target.checked)}
      onClick={(event) => {
        if (!allowed) event.preventDefault();
      }}
    />
  );
  if (allowed || !reason) return box;
  return (
    <>
      <DeferredTooltip content={reason} side="bottom">
        {box}
      </DeferredTooltip>
      <span id={reasonId} hidden>
        {reason}
      </span>
    </>
  );
}
// The "In the analysis" checkbox (E4 §7, §12): the browser's own box; without the right it stays focusable and gives its reason.

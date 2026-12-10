import type { HTMLAttributes } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

type PartialDataProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  label: string;
  status: string;
  limits?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function PartialData({
  label,
  status,
  limits,
  actionLabel,
  onAction,
  className,
  ...rest
}: PartialDataProps) {
  return (
    <div
      className={mergeClasses(
        "flex flex-wrap items-center gap-x-4 gap-y-1",
        className,
      )}
      {...rest}
    >
      <div className="flex flex-col">
        <span className="text-meta text-text-muted">{label}</span>
        <span className="flex items-center gap-stack-tight font-medium text-warning">
          <Icon glyph={triangleAlertGlyph} size="sm" />
          {status}
        </span>
      </div>
      {limits ? (
        <span className="min-w-0 text-meta text-text-muted">{limits}</span>
      ) : null}
      {actionLabel ? (
        <Button kind="tertiary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
// The PartialData strip item (05 §11): what is missing in warning, the conclusions it limits, and an optional action.

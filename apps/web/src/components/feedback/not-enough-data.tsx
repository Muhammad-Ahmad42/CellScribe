import type { HTMLAttributes } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { mergeClasses } from "@/lib/styling/variants";

type NotEnoughDataProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  label?: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function NotEnoughData({
  title,
  label,
  className,
  description,
  actionLabel,
  onAction,
  ...rest
}: NotEnoughDataProps) {
  return (
    <Card
      padding="screen"
      className={mergeClasses("flex flex-col items-start gap-2", className)}
      {...rest}
    >
      {label ? (
        <span className="text-label tracking-label text-text-muted">
          {label}
        </span>
      ) : null}
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {title}
      </Pill>
      <span className="text-meta text-text-muted">{description}</span>
      {actionLabel && onAction ? (
        <Button
          kind="tertiary"
          size="sm"
          className="-ms-3 mt-auto"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}
// The NotEnoughData state: an outline pill, one line and a small tertiary action pulled to the text edge.

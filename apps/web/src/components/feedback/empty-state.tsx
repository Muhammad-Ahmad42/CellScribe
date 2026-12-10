import type { HTMLAttributes } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Glyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { EmptyPage } from "./empty-page";

type EmptyAction =
  | { actionLabel: string; onAction: () => void }
  | { actionLabel?: undefined; onAction?: undefined };

type EmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> &
  EmptyAction & {
    title: string;
    label?: string;
    icon?: Glyph;
    description: string;
  };

export function EmptyState({
  title,
  label,
  icon,
  className,
  description,
  actionLabel,
  onAction,
  ...rest
}: EmptyStateProps) {
  if (icon) {
    return (
      <EmptyPage
        icon={icon}
        title={title}
        description={description}
        className={className}
        {...rest}
      >
        {actionLabel ? (
          <Button block onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </EmptyPage>
    );
  }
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
      <span className="font-semibold">{title}</span>
      <span className="text-meta text-text-muted">{description}</span>
      {actionLabel ? (
        <Button size="sm" className="mt-auto" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}
// The EmptyState (P12): the in-card form of the Cards board, or the full-page form when given an icon; the action is optional.

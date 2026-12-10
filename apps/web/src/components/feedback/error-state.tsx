import type { HTMLAttributes, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { circleXGlyph, rotateCwGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

type ErrorStateProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  label?: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
  retryDisabled?: boolean;
  traceId?: string;
  extra?: ReactNode;
  heading?: boolean;
  nested?: boolean;
};

const takeFocus = (title: HTMLElement | null) =>
  title?.focus({ preventScroll: true });

export function ErrorState({
  title,
  label,
  className,
  description,
  retryLabel,
  onRetry,
  retryDisabled = false,
  traceId,
  extra,
  heading = false,
  nested = false,
  ...rest
}: ErrorStateProps) {
  const Title = heading ? "h1" : "span";
  return (
    <Card
      role="alert"
      nested={nested}
      padding="screen"
      className={mergeClasses("flex flex-col items-start gap-2", className)}
      {...rest}
    >
      {label ? (
        <span className="text-label tracking-label text-text-muted">
          {label}
        </span>
      ) : null}
      <Title
        ref={heading ? takeFocus : undefined}
        tabIndex={heading ? -1 : undefined}
        className="flex items-center gap-2 font-semibold outline-none"
      >
        <Icon glyph={circleXGlyph} className="text-critical" />
        {title}
      </Title>
      <span className="text-meta text-text-muted">{description}</span>
      {traceId ? (
        <span className="font-mono text-source-link-sm text-text-muted">
          {traceId}
        </span>
      ) : null}
      <span className="mt-auto flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={rotateCwGlyph}
          disabled={retryDisabled}
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
        {extra}
      </span>
    </Card>
  );
}
// The ErrorState: a critical icon and title (the focused h1 of a page that has no other), the cause, a trace ID, Retry, a second action.

"use client";

import {
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { circleXGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

type SessionEndingProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description: string;
  signOutLabel: string;
  stayLabel: string;
  onSignOut: () => void;
  onStay: () => void;
  renewing?: boolean;
  errorLine?: string;
  statusMessage?: string;
};

export function SessionEnding({
  title,
  description,
  signOutLabel,
  stayLabel,
  onSignOut,
  onStay,
  renewing,
  errorLine,
  statusMessage,
  className,
  ...rest
}: SessionEndingProps) {
  const id = useId();
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => stay.current?.focus(), []);
  const stayOnEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") onStay();
  };
  return (
    <div
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-line`}
      onKeyDown={stayOnEscape}
      className={mergeClasses(
        "flex w-full max-w-session-bar flex-col gap-4 rounded-lg glass px-card-inline py-4 text-text tablet:flex-row tablet:items-center",
        className,
      )}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <span id={`${id}-title`} className="text-dialog-title tabular-nums">
          {title}
        </span>
        {errorLine ? (
          <span
            role="alert"
            className="flex items-start gap-2 text-meta text-critical"
          >
            <Icon glyph={circleXGlyph} size="sm" />
            {errorLine}
          </span>
        ) : null}
        <span id={`${id}-line`} className="text-meta text-text-muted">
          {description}
        </span>
      </div>
      <div className="flex flex-col gap-2 tablet:flex-row">
        <Button kind="tertiary" onClick={onSignOut}>
          {signOutLabel}
        </Button>
        <Button ref={stay} kind="primary" loading={renewing} onClick={onStay}>
          {stayLabel}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {statusMessage}
      </span>
    </div>
  );
}
// The SessionEnding bar (O14): a glass alert dialog with the time left, the safe choice focused, and Sign out and Stay signed in.

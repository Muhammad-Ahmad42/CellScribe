"use client";

import { DropdownMenu } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { circleXGlyph } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { type AppError, errorCause } from "@/lib/errors";

import type { NotificationsWords } from "../lib/notification-words";
import { fill } from "../lib/fill";

export type ListState =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "noWorkspace" }
  | { kind: "error"; error: AppError };

type NotificationListStateProps = {
  state: ListState;
  words: NotificationsWords;
  onRetry: () => void;
};

export function causeLine(error: AppError, words: NotificationsWords) {
  if (error.kind === "rate_limited") {
    return fill(words.cause.rateLimited, { seconds: error.retryAfter ?? 0 });
  }
  const cause = errorCause(error);
  return cause ? words.cause[cause] : words.cause.server;
}

function loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-menu-stack">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-menu-item-pad p-menu-item-pad">
          <span className="size-dot shrink-0" />
          <span className="flex flex-1 flex-col gap-1">
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </span>
        </div>
      ))}
    </div>
  );
}

function message(title: string, line: string) {
  return (
    <div className="flex flex-col gap-stack-text p-menu-item-pad">
      <span className="text-card-heading">{title}</span>
      <span className="text-secondary text-text-muted">{line}</span>
    </div>
  );
}

function failure(
  error: AppError,
  words: NotificationsWords,
  onRetry: () => void,
) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2 p-menu-item-pad"
    >
      <span className="flex items-center gap-2 font-semibold">
        <Icon glyph={circleXGlyph} className="text-critical" />
        {words.error.title}
      </span>
      <span className="text-meta text-text-muted">
        {causeLine(error, words)}
      </span>
      {error.traceId ? (
        <span className="font-mono text-meta text-text-muted">
          {fill(words.reference, { traceId: error.traceId })}
        </span>
      ) : null}
      <DropdownMenu.Item
        asChild
        onSelect={(event) => {
          event.preventDefault();
          onRetry();
        }}
      >
        <Button size="sm" className="outline-none">
          {words.retry}
        </Button>
      </DropdownMenu.Item>
    </div>
  );
}

export function NotificationListState({
  state,
  words,
  onRetry,
}: NotificationListStateProps) {
  if (state.kind === "loading") return loading();
  if (state.kind === "empty")
    return message(words.empty.title, words.empty.line);
  if (state.kind === "noWorkspace") {
    return message(words.noWorkspace.title, words.noWorkspace.line);
  }
  return failure(state.error, words, onRetry);
}
// O3's list states (§8) where the list sits: three skeleton rows, empty, no workspace, and the error with its cause, reference and Retry.

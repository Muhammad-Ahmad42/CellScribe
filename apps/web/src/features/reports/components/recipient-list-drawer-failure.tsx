"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import type { AppError } from "@/lib/errors";

import type { RecipientListWords } from "../lib/recipient-list-words";

type RecipientListDrawerFailureProps = {
  error: AppError | null;
  change: boolean;
  words: RecipientListWords["drawer"];
  access: AccessWords;
  onRetry: () => void;
  onShowLists: () => void;
};

export function RecipientListDrawerFailure(
  props: RecipientListDrawerFailureProps,
) {
  const { error, change, words } = props;
  if (error?.kind === "not_found") {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="font-semibold">
          {change ? words.changeNotFound : words.listNotFound}
        </p>
        <p className="text-secondary text-text-muted">
          {change ? words.changeNotFoundLine : words.listNotFoundLine}
        </p>
        <Button size="sm" onClick={props.onShowLists}>
          {words.showLists}
        </Button>
      </div>
    );
  }
  return (
    <PartError
      title={words.error}
      error={error}
      access={props.access}
      onRetry={props.onRetry}
      nested
    />
  );
}
// J11's drawer when the list or change fails (J11 §8): not found with "Show lists", else the error with its cause, reference and Retry.

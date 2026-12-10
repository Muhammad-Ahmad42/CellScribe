"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import type { AppError } from "@/lib/errors";

import type { PlansWords } from "../lib/plans-words";

type InvoicesMoreProps = {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  words: PlansWords["invoices"];
  access: AccessWords;
  onMore: () => void;
};

export function InvoicesMore(props: InvoicesMoreProps) {
  const { status, error, words, access, onMore } = props;
  if (status === "error") {
    return (
      <PartError
        nested
        title={words.moreFailed}
        {...{ error, access }}
        onRetry={onMore}
      />
    );
  }
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="-ms-3 self-start"
      loading={status === "loading"}
      onClick={onMore}
    >
      {words.more}
    </Button>
  );
}
// J18's "Show more" in the invoices footer (J18 §7): the next page joins the end, or an inline failure with Retry.

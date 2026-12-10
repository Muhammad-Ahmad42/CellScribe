import { useId } from "react";

import { OTHER_FIELD_ID } from "../lib/focus-cause-field";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import type { ListOption } from "../lib/cause-choices";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { CauseFieldError } from "./cause-field-error";

export type CauseList =
  | { kind: "loading" }
  | { kind: "failed"; retry: () => void }
  | { kind: "ready"; options: ListOption[] };

type CauseOtherSelectProps = {
  list: CauseList;
  value: string;
  error?: string;
  words: CauseFeedbackWords["reject"];
  onChange: (value: string) => void;
};

export function CauseOtherSelect(props: CauseOtherSelectProps) {
  const { list, value, error, words, onChange } = props;
  const id = OTHER_FIELD_ID;
  const errorId = useId();
  if (list.kind === "loading") {
    return <Skeleton className="ms-6 h-control w-full" />;
  }
  if (list.kind === "failed") {
    return (
      <p
        role="alert"
        className="m-0 ms-6 flex items-center gap-2 text-secondary"
      >
        {words.listFailed}
        <Button kind="tertiary" size="sm" onClick={list.retry}>
          {words.listRetry}
        </Button>
      </p>
    );
  }
  return (
    <div className="ms-6 flex flex-col gap-1">
      <label htmlFor={id} className="sr-only">
        {words.anotherName}
      </label>
      <Select
        id={id}
        options={list.options}
        value={value || undefined}
        placeholder={words.anotherPlaceholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onValueChange={onChange}
      />
      {error ? <CauseFieldError id={errorId} message={error} /> : null}
    </div>
  );
}
// O8's "Another cause" list (O8 §4.2, §8): the Select once the list is read, a skeleton while it loads, or its failure with Retry.

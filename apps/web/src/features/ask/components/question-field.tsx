"use client";

import { useId, type KeyboardEvent } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { AskWords } from "../lib/ask-words";
import type { QuestionValues } from "../schemas/question-form";

type QuestionFieldProps = {
  form: UseFormReturn<QuestionValues>;
  text: string;
  sent: number;
  words: AskWords["form"];
  onSend: () => void;
};

export function QuestionField({
  form,
  text,
  sent,
  words,
  onSend,
}: QuestionFieldProps) {
  const helpId = useId();
  const counterId = useId();
  const error = form.formState.errors.text?.message;
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    onSend();
  };
  return (
    <div className="flex flex-col gap-2">
      <Field label={words.label} error={error}>
        {(control) => (
          <Textarea
            {...control}
            {...form.register("text")}
            aria-describedby={[control["aria-describedby"], helpId, counterId]
              .filter(Boolean)
              .join(" ")}
            placeholder={words.placeholder}
            className="max-tablet:text-body-mobile"
            onKeyDown={onKeyDown}
          />
        )}
      </Field>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-meta text-text-muted">
        <span id={helpId}>{words.help}</span>
        <span id={counterId} className="tabular-nums">
          {fillTemplate(words.counter, { n: String(text.length) })}
        </span>
      </div>
      {error ? (
        <VisuallyHidden key={sent} role="alert">
          {error}
        </VisuallyHidden>
      ) : null}
    </div>
  );
}
// The question box (D11 §4, §12): the long-text field, its help and its counter wired to it, Ctrl or Cmd Enter to ask, and its message.

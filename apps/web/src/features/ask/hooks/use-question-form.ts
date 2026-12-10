"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, type UseFormReturn, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { fillTemplate } from "@/lib/format";
import { type ToastInput, useToast } from "@/lib/toasts";

import type { AskWords } from "../lib/ask-words";
import {
  questionDraftSchema,
  questionProblem,
  type QuestionValues,
} from "../schemas/question-form";
import type { AskOutcome } from "../store/ask-actions";

const DRAFT_FORM = "ask.question";
const KEEPS_TEXT = new Set(["refused", "limited", "paused", "denied"]);

type QuestionFormOptions = {
  words: AskWords["form"];
  onAsk: (text: string) => Promise<AskOutcome>;
};

type Form = UseFormReturn<QuestionValues>;

function settle(
  outcome: AskOutcome,
  form: Form,
  words: AskWords["form"],
  show: (input: ToastInput) => string,
) {
  if (outcome.kind === "refused") {
    form.setError("text", { message: outcome.message });
  } else if (outcome.kind === "limited") {
    const wait = outcome.error.retryAfter ?? undefined;
    const seconds = String(wait ?? 0);
    const message = fillTemplate(words.rateLimited, { seconds });
    show({ tone: "alert", message, retryAfter: wait });
  }
}

function useQuestionDraft(form: Form) {
  const draft = useDraft(DRAFT_FORM, questionDraftSchema);
  const text = useWatch({ control: form.control, name: "text" }) ?? "";
  const { saved, keep, drop } = draft;
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !saved?.text) return;
    restored.current = true;
    if (!form.getValues("text")) form.reset({ text: saved.text });
  }, [saved, form]);
  useEffect(() => {
    if (text) keep({ text });
    else drop();
  }, [text, keep, drop]);
  return text;
}

export function useQuestionForm({ words, onAsk }: QuestionFormOptions) {
  const [sent, setSent] = useState(0);
  const { show } = useToast();
  const form = useForm<QuestionValues>({
    defaultValues: { text: "" },
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const text = useQuestionDraft(form);
  const submit = form.handleSubmit(async (values) => {
    setSent((count) => count + 1);
    const problem = questionProblem(values.text);
    if (problem) {
      form.setError("text", { message: words[problem] });
      return;
    }
    const pending = onAsk(values.text.trim());
    form.reset({ text: "" });
    const outcome = await pending;
    if (KEEPS_TEXT.has(outcome.kind)) form.reset({ text: values.text });
    settle(outcome, form, words, show);
  });
  return { form, text, submit, sent };
}
// D11's question box in React Hook Form (D11 §7): its draft kept (P35), the length rules, and a refused question kept with its message.

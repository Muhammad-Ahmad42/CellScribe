"use client";

import { useRef, type ReactNode } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { octagonAlertGlyph } from "@/components/ui/icons";
import { Kbd } from "@/components/ui/kbd";

import { useQuestionForm } from "../hooks/use-question-form";
import type { AskWords } from "../lib/ask-words";
import type { AskOutcome } from "../store/ask-actions";
import { QuestionField } from "./question-field";

type QuestionFormProps = {
  words: AskWords["form"];
  chip: ReactNode;
  busy: boolean;
  sending: boolean;
  paused: boolean;
  onAsk: (text: string) => Promise<AskOutcome>;
};

const onMac = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.userAgent);

export function QuestionForm(props: QuestionFormProps) {
  const { words, chip, busy, sending, paused, onAsk } = props;
  const element = useRef<HTMLFormElement>(null);
  const { form, text, submit, sent } = useQuestionForm({ words, onAsk });
  const send = () => {
    if (!busy) element.current?.requestSubmit();
  };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <form
        ref={element}
        aria-label={words.name}
        noValidate
        onSubmit={(event) => {
          void submit(event);
          form.setFocus("text");
        }}
      >
        {paused ? (
          <Banner tone="critical" compact icon={octagonAlertGlyph}>
            <strong className="font-semibold">{words.pausedLead}</strong>{" "}
            {words.pausedBody}
          </Banner>
        ) : null}
        {chip}
        <QuestionField {...{ form, text, sent, words }} onSend={send} />
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 text-meta text-text-muted pointer-coarse:hidden">
            <Kbd>{onMac() ? words.cmd : words.ctrl}</Kbd>
            <Kbd>{words.enter}</Kbd>
            {words.toAsk}
          </span>
          <ActionButton
            type="submit"
            kind="primary"
            allowed={!busy}
            reason={words.wait}
            loading={sending}
            className="ms-auto max-tablet:w-full"
          >
            {words.ask}
          </ActionButton>
        </div>
      </form>
    </Card>
  );
}
// D11's question card (D11 §4, §7): the budget hold, the issue chip, the box, the key hint for fine pointers and "Ask".

"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { useAddSender } from "../hooks/use-add-sender";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { PATTERN_MARK } from "../lib/sender-focus";

type AddSenderFormProps = {
  words: AgentSettingsWords["senders"];
  api: ReturnType<typeof useAddSender>;
  allowed: boolean;
  reason?: string;
};

const problemText = (
  words: AgentSettingsWords["senders"],
  code: string | undefined,
) => (code && code in words ? words[code as keyof typeof words] : undefined);

export function AddSenderForm({
  words,
  api,
  allowed,
  reason,
}: AddSenderFormProps) {
  const { errors } = api.form.formState;
  const locked = !allowed || api.busy;
  return (
    <form
      noValidate
      className="flex flex-wrap items-start gap-4 max-tablet:flex-col max-tablet:items-stretch"
      onSubmit={(event) => void api.submit(event)}
    >
      <Field
        label={words.pattern}
        help={words.patternHelp}
        error={problemText(words, errors.pattern?.message)}
        className="min-w-0 flex-1"
      >
        {(control) => (
          <Input
            {...control}
            {...api.form.register("pattern")}
            {...{ [PATTERN_MARK]: "" }}
            placeholder={words.patternPlaceholder}
            autoComplete="off"
            spellCheck={false}
            readOnly={locked}
          />
        )}
      </Field>
      <Field
        label={words.note}
        help={words.noteHelp}
        error={problemText(words, errors.note?.message)}
        className="min-w-0 flex-1"
      >
        {(control) => (
          <Input
            {...control}
            {...api.form.register("note")}
            placeholder={words.notePlaceholder}
            readOnly={locked}
          />
        )}
      </Field>
      <div className="flex flex-col gap-field">
        <span
          aria-hidden="true"
          className="invisible text-label max-tablet:hidden"
        >
          {words.add}
        </span>
        <ActionButton
          type="submit"
          loading={api.busy}
          allowed={allowed && !api.busy}
          reason={allowed ? undefined : reason}
        >
          {words.add}
        </ActionButton>
      </div>
    </form>
  );
}
// J10's add row (J10 §4, §8): Address or domain and Note with their help, and Add sender; Enter in either field adds too.

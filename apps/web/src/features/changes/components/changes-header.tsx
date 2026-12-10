"use client";

import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangesWithheld } from "../schemas/changes-schema";

type ChangesHeaderProps = {
  zone: string;
  words: ChangesWords;
  formOpen: boolean;
  canRegister: boolean;
  withheld: ChangesWithheld | undefined;
  onRegister: () => void;
};

export function ChangesHeader(props: ChangesHeaderProps) {
  const { zone, words, formOpen, canRegister, withheld } = props;
  const button = formOpen ? null : (
    <ActionButton
      kind="primary"
      className="max-tablet:w-full"
      data-changes-register-button
      allowed={canRegister}
      reason={withheld?.reason ?? words.registerReason}
      onClick={props.onRegister}
    >
      {words.register}
    </ActionButton>
  );
  return (
    <PageHeader
      title={words.title}
      description={fillTemplate(words.line, { zone })}
      actions={button}
      className="max-tablet:[&>div:last-child]:w-full"
    />
  );
}
// D9's header (D9 §4, §7): the title, the zone line, and "Register a change", withheld with its reason, hidden while the form is open.

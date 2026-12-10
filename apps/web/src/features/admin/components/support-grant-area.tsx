"use client";

import { useState } from "react";

import { ActionButton } from "@/components/ui/action-button";

import { useGrantDraft } from "../hooks/use-grant-form";
import type { useSupportActions } from "../hooks/use-support-actions";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { SupportAccess } from "../schemas/support-grants-schema";
import { SupportGrantForm } from "./support-grant-form";

type SupportGrantAreaProps = {
  access: SupportAccess;
  words: ServiceHealthWords;
  actions: ReturnType<typeof useSupportActions>;
};

export function SupportGrantArea({
  access,
  words,
  actions,
}: SupportGrantAreaProps) {
  const draft = useGrantDraft();
  const [open, setOpen] = useState(() => draft.saved !== null);
  const withheld = access.withheld.find((each) => each.action === "grant");
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>("[data-support-grant]")?.focus(),
    );
  };
  if (open && !withheld) {
    return (
      <SupportGrantForm
        people={access.staff.people}
        words={words}
        busy={actions.busy.includes("grant")}
        onGrant={async (values) => {
          const result = await actions.grant(values);
          if (result.ok) setOpen(false);
          return result;
        }}
        onCancel={close}
      />
    );
  }
  return (
    <ActionButton
      data-support-grant=""
      kind="primary"
      className="self-start max-tablet:w-full"
      allowed={!withheld}
      reason={withheld?.reason}
      onClick={() => setOpen(true)}
    >
      {words.support.grant}
    </ActionButton>
  );
}
// J21's "Grant access", the page's one primary, or the form in its place; withheld with the API's reason when the person can't grant.

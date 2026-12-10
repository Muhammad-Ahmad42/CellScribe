"use client";

import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useHydrated } from "../hooks/use-hydrated";

type InvitationActionBodyProps = {
  text?: string;
  label: string;
  busyLabel: string;
  busy: boolean;
  onPress(): void;
};

export function InvitationActionBody({
  text,
  label,
  busyLabel,
  busy,
  onPress,
}: InvitationActionBodyProps) {
  const hydrated = useHydrated();
  return (
    <div className="flex flex-col gap-4">
      {text ? <p className="text-body">{text}</p> : null}
      <Button
        kind="primary"
        size="lg"
        touch
        block
        loading={busy}
        disabled={!hydrated}
        onClick={onPress}
      >
        {label}
      </Button>
      <VisuallyHidden role="status">{busy ? busyLabel : null}</VisuallyHidden>
    </div>
  );
}
// A2's one-line bodies (A2 §4): an optional text line and the primary button, for sign in to join, join and sign out and continue.

"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { displayName, fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { heldTimeText } from "../lib/held-time";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import { HeldNote } from "./held-note";
import type { HeldPanelProps } from "./held-panel-props";

type NotHeldProps = Pick<HeldPanelProps, "workspaceId" | "words" | "clock"> & {
  email: QuarantinedEmail;
};

export function HeldNotHeld(props: NotHeldProps) {
  const { workspaceId, words, clock, email } = props;
  const canOpen = useCan("agent_runs.read");
  const time = email.released_at
    ? heldTimeText(email.released_at, clock.zone, clock.now, words.panel).shown
    : "";
  const name = displayName(email.released_by?.name ?? "");
  const href = hrefFor("emailAgent.emailRun", {
    workspaceId,
    emailId: email.id,
  });
  return (
    <HeldNote
      title={words.panel.notHeldTitle}
      line={fillTemplate(words.panel.notHeldLine, { name, time })}
    >
      {canOpen ? (
        <Button asChild kind="tertiary" size="sm" className="-ms-3">
          <Link href={href}>{words.panel.openRun}</Link>
        </Button>
      ) : null}
    </HeldNote>
  );
}
// The panel for an email someone else released (F7 §8): who released it and when, and "Open the email run" when the role may.

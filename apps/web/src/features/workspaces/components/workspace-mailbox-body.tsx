"use client";

import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type {
  MailboxWords,
  SetupToastWords,
} from "../lib/setup-checklist-words";
import { linkReason } from "../lib/withheld-link";
import type { Setup } from "../schemas/setup-schema";
import { MailboxAddress } from "./mailbox-address";
import { MailboxZone } from "./mailbox-zone";
import { SetupLink } from "./setup-link";

export type WorkspaceMailboxBodyProps = {
  setup: Setup;
  workspaceId: string;
  zone: string;
  words: MailboxWords;
  toasts: SetupToastWords;
};

export function WorkspaceMailboxBody(props: WorkspaceMailboxBodyProps) {
  const { setup, workspaceId, zone, words, toasts } = props;
  const { mailbox } = setup.running;
  const reason = linkReason(
    setup.withheld_actions,
    "open_agent_settings",
    words.needsRoles,
  );
  return (
    <>
      {mailbox ? (
        <MailboxAddress {...{ words, toasts }} address={mailbox.address} />
      ) : (
        <p className="text-secondary text-text-muted">{words.errorTitle}</p>
      )}
      <MailboxZone zone={zone} words={words} />
      <Banner icon={infoGlyph} compact>
        <strong className="font-semibold">{words.allowlistLead}</strong>{" "}
        {words.allowlist}
      </Banner>
      <SetupLink
        kind="tertiary"
        size="sm"
        className="-ms-3 self-start"
        href={hrefFor("settings.emailAgent", { workspaceId })}
        reason={reason}
      >
        {words.openSettings}
      </SetupLink>
    </>
  );
}
// The mailbox card once the setup is read (B5 §4, §8): the address or that it could not be read, the zone, the allowlist, and J10.

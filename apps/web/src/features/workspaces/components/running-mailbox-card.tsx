"use client";

import { checkGlyph, circleXGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";

import { mailboxLine } from "../lib/running-lines";
import { linkReason } from "../lib/withheld-link";
import type { RunningCardsProps } from "../lib/running-props";
import { RunningCard } from "./running-card";
import { RunningPartMissing } from "./running-part-missing";
import { SetupLink } from "./setup-link";

export function RunningMailboxCard(props: RunningCardsProps) {
  const { setup, workspaceId, zone, words } = props;
  const { mailbox } = setup.running;
  if (!mailbox) {
    return (
      <RunningCard label={words.mailbox}>
        <RunningPartMissing {...props} />
      </RunningCard>
    );
  }
  const lost = mailbox.state === "disconnected";
  return (
    <RunningCard label={words.mailbox}>
      <span className="font-medium wrap-anywhere">{mailbox.address}</span>
      {lost ? (
        <Pill tone="critical" icon={circleXGlyph}>
          {words.disconnected}
        </Pill>
      ) : (
        <Pill tone="success" icon={checkGlyph}>
          {words.connected}
        </Pill>
      )}
      <p className="text-secondary text-text-muted tabular-nums">
        {mailboxLine(mailbox, zone, words)}
      </p>
      {lost ? (
        <SetupLink
          kind="tertiary"
          size="sm"
          className="-ms-3"
          href={hrefFor("settings.dataSources", { workspaceId })}
          reason={linkReason(
            setup.withheld_actions,
            "open_data_sources",
            words.needsRoles,
          )}
        >
          {words.openSources}
        </SetupLink>
      ) : null}
    </RunningCard>
  );
}
// B7's Mailbox card (B7 §4, §8): the address, connected or not, its last email, and the way to J7 when it is disconnected.

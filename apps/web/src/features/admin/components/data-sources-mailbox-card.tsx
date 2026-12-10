"use client";

import { ActionButton } from "@/components/ui/action-button";
import { mailGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { actionLook, type SourceHandlers } from "../lib/data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import { DataSourcesAddressRows } from "./data-sources-address-rows";
import { DataSourcesArrivalRow } from "./data-sources-arrival-row";
import { DataSourcesCard } from "./data-sources-card";
import { DataSourcesFileRows } from "./data-sources-file-rows";
import { DataSourcesGatedLink } from "./data-sources-gated-link";
import { DataSourcesMailboxBanner } from "./data-sources-mailbox-banner";
import { DataSourcesStateBlock } from "./data-sources-state-block";
import { DataSourcesTestButton } from "./data-sources-test-button";

export type SourceCardProps = {
  workspaceId: string;
  source: Source;
  zone: string;
  unchecked: boolean;
  words: DataSourcesWords;
  handlers: SourceHandlers;
};

export function DataSourcesMailboxCard(props: SourceCardProps) {
  const { workspaceId, source, words, handlers } = props;
  const health = useCan("service_health.read");
  const mailbox = source.mailbox;
  const address = mailbox?.address ?? source.name;
  const resume = source.paused_at !== null;
  const look = actionLook(source, resume ? "resume" : "pause", words);
  const actions = (
    <>
      <DataSourcesTestButton
        source={source}
        words={words}
        onTest={handlers.test}
      />
      <ActionButton
        kind="secondary"
        size="sm"
        allowed={look.allowed}
        reason={look.reason}
        onClick={() => void handlers.setPaused(source, !resume)}
      >
        {resume ? words.mailbox.resume : words.mailbox.pause}
      </ActionButton>
      {source.state === "disconnected" ? (
        <DataSourcesGatedLink
          allowed={health}
          href={hrefFor("settings.serviceHealth", { workspaceId })}
          label={words.mailbox.openServiceHealth}
          reason={null}
        />
      ) : null}
    </>
  );
  return (
    <DataSourcesCard
      icon={mailGlyph}
      label={words.mailbox.label}
      title={address}
      line={words.mailbox.line}
      state={<DataSourcesStateBlock {...props} />}
      actions={actions}
    >
      <dl>
        {mailbox ? (
          <DataSourcesAddressRows mailbox={mailbox} {...props} />
        ) : null}
        <DataSourcesFileRows {...props} />
        <DataSourcesArrivalRow {...props} onSave={handlers.saveArrival} />
      </dl>
      <DataSourcesMailboxBanner {...props} address={address} />
    </DataSourcesCard>
  );
}
// The watched mailbox's card (J7 §4, §8): its state, Test, Pause or Resume, its rows and its banner; service health when disconnected.

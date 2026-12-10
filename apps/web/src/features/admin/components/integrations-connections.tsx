"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useIntegrationWrites } from "../hooks/use-integration-writes";
import type { IntegrationsView } from "../hooks/use-integrations";
import type { IntegrationsWords } from "../lib/integrations-words";
import { ConnectionsCard } from "./connections-card";
import { ConnectionRowsSkeleton } from "./integrations-skeleton";

type IntegrationsConnectionsProps = {
  workspaceId: string;
  read: IntegrationsView;
  zone: string;
  words: IntegrationsWords;
  access: AccessWords;
};

export function IntegrationsConnections(props: IntegrationsConnectionsProps) {
  const { workspaceId, read, zone, words, access } = props;
  const writes = useIntegrationWrites({
    workspaceId,
    store: read.store,
    words,
  });
  const { error, status, data } = read.resource;
  const state = data ? null : status === "error" ? (
    <PartError
      title={words.cards.loadFailed}
      error={error}
      access={access}
      onRetry={read.retry}
    />
  ) : (
    <ConnectionRowsSkeleton label={words.loading} />
  );
  const shared = {
    list: data ?? null,
    state,
    zone,
    testing: writes.testing,
    words,
    onTest: (row: Parameters<typeof writes.test>[0]) => void writes.test(row),
    onConnect: writes.connect,
  };
  return (
    <>
      <ConnectionsCard category="ticketing" {...shared} />
      <ConnectionsCard category="chat" {...shared} />
    </>
  );
}
// J15's two connection cards on one read (J15 §4.4, §4.5): each with its rows, its skeleton, or the error with Retry.

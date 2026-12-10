"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { zonedDay } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";

import type { ApiKeysView } from "../hooks/use-api-keys";
import { useApiKeyMore, useApiKeyWrites } from "../hooks/use-api-key-writes";
import type { IntegrationsWords } from "../lib/integrations-words";
import { ApiKeyRowsSkeleton } from "./api-key-rows-skeleton";
import { ApiKeysCard } from "./api-keys-card";
import { NewKeyDialog } from "./new-key-dialog";

type IntegrationsKeysProps = {
  workspaceId: string;
  workspaceName: string;
  read: ApiKeysView;
  clock: ZoneClock;
  words: IntegrationsWords;
  access: AccessWords;
};

type Fresh = { name: string; secret: string };

export function IntegrationsKeys(props: IntegrationsKeysProps) {
  const { workspaceId, workspaceName, read, clock, words, access } = props;
  const [fresh, setFresh] = useState<Fresh | null>(null);
  const { store } = read;
  const writes = useApiKeyWrites({
    workspaceId,
    store,
    words,
    onFresh: setFresh,
  });
  const paging = useApiKeyMore(workspaceId, store);
  const { error, status, data } = read.resource;
  if (error?.kind === "permission" && !data) return null;
  const state = data ? null : status === "error" ? (
    <PartError
      title={words.keysFailed}
      error={error}
      access={access}
      onRetry={read.retry}
    />
  ) : (
    <ApiKeyRowsSkeleton label={words.loading} />
  );
  return (
    <>
      <ApiKeysCard
        list={data ?? null}
        state={state}
        workspaceName={workspaceName}
        zone={clock.zone}
        today={zonedDay(clock.now, clock.zone)}
        words={words}
        access={access}
        moreState={paging.moreState}
        onCreate={writes.create}
        onRevoke={writes.revoke}
        onMore={() => void paging.more()}
      />
      {fresh ? (
        <NewKeyDialog
          name={fresh.name}
          secret={fresh.secret}
          words={words.fresh}
          onClose={() => setFresh(null)}
        />
      ) : null}
    </>
  );
}
// J15's keys part (J15 §4.7, §7): the card on its own read, hidden without the capability, and the new key held only until closed.

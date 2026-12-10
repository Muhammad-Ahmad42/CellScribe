"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { type NetworkHealthWords, NetworkHealthPage } from "@/features/network";
import type { FiltersWords } from "@/features/worklist";
import { useCan } from "@/lib/session";

import { DeferredFilters } from "./deferred-filters";

type NetworkHealthScreenProps = {
  workspaceId: string;
  words: NetworkHealthWords;
  filtersWords: FiltersWords;
  access: AccessWords;
};

export function NetworkHealthScreen(props: NetworkHealthScreenProps) {
  const { workspaceId, words, filtersWords, access } = props;
  const allowed = useCan("issues.read");
  return (
    <NetworkHealthPage
      {...{ workspaceId, words, access }}
      renderFilters={({ day, ignored, leading }) => (
        <DeferredFilters
          workspaceId={workspaceId}
          page="network"
          day={day}
          words={filtersWords}
          ignored={ignored}
          allowed={allowed}
          leading={leading}
        />
      )}
    />
  );
}
// D6 with O15's filters placed in its controls row by the route: the worklist feature's host, opened from the network feature's page.

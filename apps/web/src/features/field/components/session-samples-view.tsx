"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";

import type { useSessionSamples } from "../hooks/use-field-session";
import { sampleRow } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import { SessionPlaceCards } from "./session-place-cards";
import { SessionPlacesTable } from "./session-places-table";
import { SessionSamplesFooter } from "./session-samples-footer";

type SessionSamplesViewProps = {
  read: ReturnType<typeof useSessionSamples>;
  zone: string;
  words: SessionWords;
  access: AccessWords;
  selectedId: string | null;
  onPick: (id: string) => void;
};

export function SessionSamplesView(props: SessionSamplesViewProps) {
  const { read, zone, words, access, selectedId, onPick } = props;
  const { resource } = read;
  const list = resource.data;
  if (!list && resource.status === "error") {
    return (
      <PartError
        nested
        title={words.places.loadFailed}
        error={resource.error}
        access={access}
        onRetry={read.retry}
        className="m-4"
      />
    );
  }
  if (!list) {
    return (
      <div aria-busy="true" className="flex flex-col gap-2 p-4">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-table-row-compact w-full" />
        ))}
      </div>
    );
  }
  const rows = list.rows.map((sample) => sampleRow(sample, zone, words));
  const table = { rows, route: true, words, selectedId, onPick };
  return (
    <>
      <SessionPlacesTable {...table} />
      <SessionPlaceCards {...table} />
      <SessionSamplesFooter
        shown={list.rows.length}
        total={list.total}
        more={list.next_cursor !== null}
        state={read.more}
        words={words.places}
        onMore={read.showMore}
      />
    </>
  );
}
// The table view of a route (K14 §8): its readings 50 a page with "Show more", cards on a phone, its own error with Retry.

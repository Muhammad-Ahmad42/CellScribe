"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { PageHeader } from "@/components/layout/page-header";

import { useEnergyScreen } from "../hooks/use-energy-screen";
import { momentLine } from "../lib/energy-text";
import type { EnergyWords } from "../lib/energy-words";
import { EnergyBody } from "./energy-body";

export type EnergyPageProps = {
  workspaceId: string;
  words: EnergyWords;
  access: AccessWords;
};

export function EnergyPage({ workspaceId, words, access }: EnergyPageProps) {
  const screen = useEnergyScreen(workspaceId, words);
  const { resource, list } = screen.candidates;
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const { zone } = screen;
  const asOf = list?.as_of
    ? ` ${momentLine(words.asOf, list.as_of, zone)}`
    : "";
  return (
    <>
      <PageHeader title={words.title} description={`${words.line}${asOf}`} />
      {list?.stale ? (
        <StaleBanner lead={words.stale.lead}>
          {momentLine(words.stale.line, list.stale.last_file_at, zone)}
        </StaleBanner>
      ) : null}
      <EnergyBody {...{ workspaceId, screen, words, access }} />
      <p aria-live="polite" className="sr-only">
        {screen.announcement}
      </p>
    </>
  );
}
// D13 Energy-saving advisor (D13 §4): the header, the stale banner, the body by state and the live line; A8 or A9 in place.

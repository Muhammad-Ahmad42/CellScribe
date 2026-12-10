"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { ZoneClock } from "@/lib/format";

import { useDataHealthQuery } from "../hooks/use-data-health-query";
import { useDataHealthReady } from "../hooks/use-data-health-ready";
import { useDataHealthStart } from "../hooks/use-data-health-start";
import { useReplaceNotices } from "../hooks/use-replace-notices";
import { primaryHref, primaryOf } from "../lib/load-health-primary";
import { loadPeriod } from "../lib/load-health-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import { DataHealthBanners } from "./data-health-banners";
import { DataHealthHeader } from "./data-health-header";
import { DataHealthPrimary } from "./data-health-primary";
import { DataHealthSummary } from "./data-health-summary";
import { LoadHealthCells } from "./load-health-cells";
import { LoadHealthFiles } from "./load-health-files";
import { LoadHealthRejects } from "./load-health-rejects";

export type DataHealthContentProps = {
  workspaceId: string;
  loadId: string;
  load: LoadHealth;
  clock: ZoneClock;
  crumbsLabel: string;
  listLabel: string;
  words: LoadHealthWords;
  access: AccessWords;
  onRefresh: () => void;
};

export function DataHealthContent(props: DataHealthContentProps) {
  const { workspaceId, loadId, load, clock, words, access } = props;
  const query = useDataHealthQuery();
  const [heard, setHeard] = useState("");
  const start = useDataHealthStart({
    workspaceId,
    load,
    excluded: query.excluded,
    words: words.banners,
  });
  useReplaceNotices({
    workspaceId,
    words: words.replace,
    onLoaded: props.onRefresh,
    onHeard: setHeard,
  });
  useDataHealthReady(load, words, setHeard);
  const choice = { from: query.from, excluded: query.excluded.length };
  const primary = primaryOf(load, choice, words);
  const href = primaryHref(workspaceId, load, {
    kind: primary.kind,
    from: query.from,
    excluded: query.excluded,
  });
  return (
    <>
      <DataHealthHeader
        {...{ workspaceId, load, words }}
        from={query.from}
        crumbsLabel={props.crumbsLabel}
        listLabel={props.listLabel}
        primary={
          <DataHealthPrimary
            primary={primary}
            href={href}
            busy={start.busy}
            onContinue={start.start}
          />
        }
      />
      <DataHealthBanners
        {...{ workspaceId, load, clock }}
        words={words.banners}
        failure={start.failure}
      />
      <DataHealthSummary load={load} words={words} />
      <LoadHealthFiles
        {...{ workspaceId, load, clock, words }}
        period={loadPeriod(load)}
      />
      {load.rejects ? (
        <LoadHealthRejects
          workspaceId={workspaceId}
          loadId={load.rejects.load_id}
          first={load.rejects}
          words={words.rejects}
        />
      ) : null}
      <LoadHealthCells
        {...{ workspaceId, loadId, load, query, access }}
        words={words.cells}
        onHeard={setHeard}
      />
      <VisuallyHidden role="status">{heard}</VisuallyHidden>
    </>
  );
}
// E4's page when the load has read (E4 §4): header, banners, summary, Files, rejected rows and Cells, with the one polite line.

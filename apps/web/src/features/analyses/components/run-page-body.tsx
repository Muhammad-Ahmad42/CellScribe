"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { fillTemplate, formatShortDay } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame/use-document-title";
import { ForgetReads, ReadVisitProvider, useZoneClock } from "@/lib/reads";

import { useRun } from "../hooks/use-run";
import type { AnalysesWords } from "../lib/analyses-words";
import { stageOf } from "../lib/run-view";
import { DataBanners } from "./data-banners";
import { RunBanners } from "./run-banners";
import { RunFailure } from "./run-failure";

export type RunPageProps = {
  workspaceId: string;
  runId: string;
  page: string;
  words: Pick<AnalysesWords, "run" | "banners">;
  access: AccessWords;
  header: ReactNode;
  children: ReactNode;
};

const SHOWN = ["pending", "done", "superseded"];

export function RunPageBody(props: RunPageProps) {
  const { workspaceId, runId, page, words, access, header, children } = props;
  const { resource, retry } = useRun(workspaceId, runId);
  const { zone } = useZoneClock(workspaceId);
  const run = resource.data;
  const day = run ? formatShortDay(run.day) : null;
  useDocumentTitle(day ? fillTemplate(words.run.document, { day }) : null);
  if (resource.status === "error") {
    const { error } = resource;
    const failure = { workspaceId, page, error, access, onRetry: retry };
    return <RunFailure {...failure} title={words.run.error} />;
  }
  const stage = stageOf(run);
  const shown = SHOWN.includes(stage);
  const marked = { workspaceId, words: words.banners };
  return (
    <>
      {header}
      {run ? <RunBanners {...marked} run={run} stage={stage} /> : null}
      {run && shown ? (
        <DataBanners {...marked} zone={zone} marks={run} />
      ) : null}
      <ReadVisitProvider stage={stage === "pending" ? null : stage}>
        {shown ? children : <ForgetReads />}
      </ReadVisitProvider>
    </>
  );
}
// E6's run and its parts (E6 §8): a running or failed run shows only its banner, and the parts read again whenever its stage changes.

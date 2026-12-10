"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ReadVisitProvider } from "@/lib/reads";

import type { ProgressWords } from "../lib/progress-words";
import { ProgressBody } from "./progress-body";

export type ProgressPageProps = {
  workspaceId: string;
  runId: string;
  page: string;
  listLabel: string;
  words: ProgressWords;
  access: AccessWords;
};

export function ProgressPage(props: ProgressPageProps) {
  return (
    <ReadVisitProvider>
      <ProgressBody {...props} />
    </ReadVisitProvider>
  );
}
// E5 Analysis progress (E5 §4): one visit for the run, which the header, banners, steps and side card all read.

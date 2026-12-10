"use client";

import { ReadVisitProvider } from "@/lib/reads";

import { RunPageBody, type RunPageProps } from "./run-page-body";

export function RunPage(props: RunPageProps) {
  return (
    <ReadVisitProvider>
      <RunPageBody {...props} />
    </ReadVisitProvider>
  );
}
// E6's page around its parts: one visit for the run, which the page itself reads, around the visit of the parts it gates.

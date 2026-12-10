"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ReadVisitProvider } from "@/lib/reads";

import type { LoadHealthWords } from "../lib/load-health-words";
import { DataHealthBody } from "./data-health-body";

export type DataHealthPageProps = {
  workspaceId: string;
  loadId: string;
  page: string;
  crumbsLabel: string;
  listLabel: string;
  words: LoadHealthWords;
  access: AccessWords;
};

export function DataHealthPage(props: DataHealthPageProps) {
  return (
    <ReadVisitProvider>
      <DataHealthBody {...props} />
    </ReadVisitProvider>
  );
}
// E4 Data health check (E4 §4): one visit for the load, which the header, summary, Files, rejected rows and Cells read.

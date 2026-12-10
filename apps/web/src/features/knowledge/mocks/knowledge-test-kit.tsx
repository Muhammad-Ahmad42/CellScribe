import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import type { ReactElement } from "react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { renderInPage, WS } from "@/lib/reads/mocks/page-test-kit";

import { KnowledgePage } from "../components/knowledge-page";
import { knowledgeWords } from "../lib/knowledge-words";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export function testKnowledgeWords() {
  const file = join(process.cwd(), "messages", "en", "knowledge");
  const raw = readFileSync(join(file, "knowledge-base.json"), "utf8");
  return knowledgeWords({ "knowledge-base": JSON.parse(raw) });
}

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

function Page() {
  return (
    <KnowledgePage
      workspaceId={WS}
      words={testKnowledgeWords()}
      access={testAccessWords()}
    />
  );
}

export function openKnowledge({ search = "", onUrlUpdate }: Opening = {}) {
  const ui: ReactElement = (
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <Page />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>
  );
  return renderInPage(ui);
}
// Test kit for D12: its words from the message file and the page rendered with an address, the toaster and the frame's providers.

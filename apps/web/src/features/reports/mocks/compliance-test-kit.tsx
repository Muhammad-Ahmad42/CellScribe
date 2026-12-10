import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { Toaster } from "@/components/feedback/toaster";
import { testAccessWords } from "@/components/feedback/access-test-kit";
import { rejectWordsSchema } from "@/lib/approvals";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";

import { CompliancePacksPage } from "../components/compliance-packs-page";
import { type ComplianceWords, complianceWords } from "../lib/compliance-words";
import { resetMockPacks } from "./compliance-mock-state";
import { resetMockPackWrites } from "./compliance-mock-writes";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const testComplianceWords = (): ComplianceWords =>
  complianceWords({
    "compliance-packs": readMessages("reports/compliance-packs"),
  });

const rejectWords = () => rejectWordsSchema.parse(readMessages("reject"));

export function resetPacks(controls: Partial<typeof DEFAULT_CONTROLS> = {}) {
  resetMockPacks();
  resetMockPackWrites();
  setMockControls({ ...DEFAULT_CONTROLS, ...controls });
}

export function renderPacks(workspaceId: string, search = "") {
  return renderInPage(
    <NuqsTestingAdapter hasMemory searchParams={search}>
      <CompliancePacksPage
        workspaceId={workspaceId}
        words={testComplianceWords()}
        access={testAccessWords()}
        reject={rejectWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}
// Test kit for G3: its words from the message file, the page rendered with an address, and the mock packs and controls put back.

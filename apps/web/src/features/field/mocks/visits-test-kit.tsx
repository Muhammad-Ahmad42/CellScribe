import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, renderInPage } from "@/lib/reads/mocks/page-test-kit";

import { VisitsPage } from "../components/visits-page";
import { visitsFormWords } from "../lib/visits-form-words";
import { visitsWords } from "../lib/visits-words";
import { resetMockVisits } from "./visits-mock-state";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const testVisitsWords = () =>
  visitsWords({ visits: readMessages("field/visits") });

export const testVisitsFormWords = () =>
  visitsFormWords({ "visits-form": readMessages("field/visits-form") });

type Controls = Partial<typeof DEFAULT_CONTROLS>;

export function resetVisits(controls: Controls = {}) {
  resetMockVisits();
  setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "engineer", ...controls });
}

export const withVariant = (variant: string): Controls => ({
  variants: { field: variant },
});

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderVisits(workspaceId: string, opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  return renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <VisitsPage
        workspaceId={workspaceId}
        words={testVisitsWords()}
        formWords={testVisitsFormWords()}
        access={testAccessWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}
// Test kit for K13: its words from the message files, the page rendered with an address, and the mock visits and controls put back.

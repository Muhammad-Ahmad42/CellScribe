import type { OnUrlUpdateFunction } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import type { Scenario } from "@/lib/mock/controls";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages, REFERENCE_NOW } from "@/lib/reads/mocks/page-test-kit";

import { DataHealthPage } from "../components/data-health-page";
import { loadHealthWords } from "../lib/load-health-words";
import { resetReceivedFiles } from "./received-files";
import { resetStartedRuns } from "./started-runs";
import { resetMockUploads } from "@/features/analyses/services/files-service.mock";
import { LOAD_ID } from "./loads.fixtures";
import { renderAnalysisPage, WS } from "./start-upload-test-kit";

export { LOAD_ID, WS };
export { fileNamed } from "./start-upload-test-kit";

export const healthWords = loadHealthWords(readMessages("analyses"));

type Choice = {
  variant?: string | null;
  role?: string;
  scenario?: Scenario;
};

export function chooseHealth(choice: Choice = {}) {
  resetStartedRuns();
  resetReceivedFiles();
  resetMockUploads();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(REFERENCE_NOW));
  const variants: Record<string, string> = choice.variant
    ? { analyses: choice.variant }
    : {};
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: choice.role ?? "engineer",
    scenario: choice.scenario ?? "default",
    release: "mvp",
    variants,
  });
}

export function openHealth(
  search = "",
  options: {
    role?: string;
    loadId?: string;
    onUrlUpdate?: OnUrlUpdateFunction;
    extra?: ReactNode;
  } = {},
) {
  return renderAnalysisPage(
    <>
      <DataHealthPage
        workspaceId={WS}
        loadId={options.loadId ?? LOAD_ID}
        page="Data health check"
        crumbsLabel="Breadcrumb"
        listLabel="Analyses"
        words={healthWords}
        access={testAccessWords()}
      />
      {options.extra}
    </>,
    { search, rolePreset: options.role, onUrlUpdate: options.onUrlUpdate },
  );
}
// Test kit for E4: its words from the message file, the mock controls for a variant, role or scenario, and the page opened on its load.

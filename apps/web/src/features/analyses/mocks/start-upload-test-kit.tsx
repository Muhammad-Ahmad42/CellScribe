import { act, fireEvent, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import type { ReactElement } from "react";
import { vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { EventsProvider } from "@/lib/realtime";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { type StartPageWords, startWords } from "../lib/start-words";
import {
  uploadPageWords,
  uploadProgressWords,
  type UploadWords,
} from "../lib/upload-words";
import { resetMockUploads } from "@/features/analyses/services/files-service.mock";
import { resetReceivedFiles } from "./received-files";
import { resetStartedRuns } from "./started-runs";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;

export const WS = NORTH.id;
const raw = () => readMessages("analyses");
const crumbs = { crumbs: "Breadcrumb", listCrumb: "Analyses" };

export const access = testAccessWords();
export const uploadWords: UploadWords = {
  ...uploadPageWords(raw()),
  ...crumbs,
};
export const progressWords = uploadProgressWords(raw());
export const startPageWords: StartPageWords = {
  ...startWords(raw()),
  ...crumbs,
};

export function setControls(
  variant: string | null = null,
  rolePreset = "engineer",
) {
  resetStartedRuns();
  resetReceivedFiles();
  resetMockUploads();
  const variants: Record<string, string> = variant ? { analyses: variant } : {};
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset,
    release: "mvp",
    variants,
  });
}

type RenderOptions = {
  search?: string;
  rolePreset?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
};

export function renderAnalysisPage(
  ui: ReactElement,
  options: RenderOptions = {},
) {
  const preset = options.rolePreset ?? "engineer";
  const me = buildMe({ preset, workspaceId: WS, release: "mvp" });
  const fake = fakeSession(me);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(
    <NuqsTestingAdapter
      hasMemory
      searchParams={options.search ?? ""}
      onUrlUpdate={options.onUrlUpdate}
    >
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={WS}>
            <SessionScopeProvider scope={{ workspaceId: WS }}>
              <EventsProvider workspaceId={WS}>{ui}</EventsProvider>
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
  return { user, ...view };
}

export const fileNamed = (name: string, megabytes = 4.2) => {
  const file = new File(["kpi"], name, { type: "text/csv" });
  Object.defineProperty(file, "size", {
    value: Math.round(megabytes * 1000000),
  });
  return file;
};

export function chooseFiles(container: HTMLElement, files: File[]) {
  const input = container.querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("No file input");
  fireEvent.change(input, { target: { files } });
}

export const pass = (milliseconds: number) =>
  act(() => vi.advanceTimersByTimeAsync(milliseconds));
// Test kit for E2, E3 and O11: their real words, the engineer's mock controls, the page's providers, test files and the clock.

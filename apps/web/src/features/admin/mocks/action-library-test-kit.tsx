import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { ActionLibraryPage } from "../components/action-library-page";
import { actionLibraryWords } from "../lib/action-library-words";
import {
  ACTION_LIBRARY_SOURCE,
  resetMockActionLibrary,
} from "./action-library-mock-state";

export const testActionLibraryWords = () =>
  actionLibraryWords({
    settings: { "action-library": readMessages("settings/action-library") },
  });

export function renderActionLibrary(search = "") {
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter searchParams={search} hasMemory>
        <ActionLibraryPage
          workspaceId={WS}
          words={testActionLibraryWords()}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function withActionLibrary(controls: Partial<MockControls> = {}) {
  setMockControls({ rolePreset: "workspace_admin", ...controls });
}

export function withActionLibraryVariant(
  variant: string,
  controls: Partial<MockControls> = {},
) {
  withActionLibrary({
    ...controls,
    variants: { [ACTION_LIBRARY_SOURCE]: variant },
  });
}

export function resetActionLibrary() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockActionLibrary();
}
// Test kit for J13: its words, the page with a toaster and the guard, the workspace admin's controls, and the reset.

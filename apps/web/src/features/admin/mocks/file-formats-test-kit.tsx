import { screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { FileFormatsPage } from "../components/file-formats-page";
import { fileFormatsWordsSchema } from "../lib/file-formats-words";
import { resetColumnMapMocks } from "./column-map-mock-state";
import { resetTestMocks } from "./column-map-test-mock";

export const words = fileFormatsWordsSchema.parse(
  readMessages("settings/file-formats"),
);

export function renderJ8(search = "") {
  const unsaved = createUnsavedStore();
  const onUrlUpdate = vi.fn();
  renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={search}
        onUrlUpdate={onUrlUpdate}
      >
        <FileFormatsPage
          workspaceId={WS}
          words={words}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { unsaved, onUrlUpdate };
}

export const targetOf = (header: string) =>
  screen.findByRole("combobox", { name: `Maps to, for column ${header}` });

export function setJ8Controls(
  variant?: string,
  rolePreset = "workspace_admin",
) {
  setMockControls({ rolePreset, variants: variant ? { admin: variant } : {} });
}

export function withJ8Controls() {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, rolePreset: "workspace_admin" });
    resetColumnMapMocks();
    resetTestMocks();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
    Element.prototype.releasePointerCapture ??= () => undefined;
  });
  afterEach(() => setMockControls(DEFAULT_CONTROLS));
}
// Test kit for J8: its real words, the page on a session with the address and the guard, and the mock controls as a workspace admin.

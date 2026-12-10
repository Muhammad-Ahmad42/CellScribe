import { screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach } from "vitest";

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

import { DataSourcesPage } from "../components/data-sources-page";
import { dataSourcesWords } from "../lib/data-sources-words";
import { resetMockImports } from "./data-sources-import-mock-state";
import { resetMockSources } from "./data-sources-mock-state";
import { resetMockTestWalks } from "./data-sources-test-walk";

export const words = dataSourcesWords({
  settings: { "data-sources": readMessages("settings/data-sources") },
});
export const ADDRESS = "kpi-reports@mail.cellscribe.example";

const ADMIN: Partial<MockControls> = {
  rolePreset: "workspace_admin",
  release: "mvp",
};

export function renderJ7(search = "") {
  renderInPage(
    <UnsavedContext value={createUnsavedStore()}>
      <NuqsTestingAdapter searchParams={search}>
        <DataSourcesPage
          workspaceId={WS}
          words={words}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
}

export const mailboxCard = () =>
  screen.findByRole("article", { name: ADDRESS });

export function setJ7Controls(controls: Partial<MockControls>) {
  setMockControls({ ...DEFAULT_CONTROLS, ...ADMIN, ...controls });
}

export function withJ7Controls() {
  beforeEach(() => {
    setJ7Controls({});
    resetMockSources();
    resetMockImports();
    resetMockTestWalks();
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.scrollIntoView ??= () => undefined;
  });
  afterEach(() => {
    resetMockTestWalks();
    setMockControls(DEFAULT_CONTROLS);
  });
}
// Test kit for J7: its real words, the page on a session with the address and the guard, a workspace admin on the MVP, mocks reset.

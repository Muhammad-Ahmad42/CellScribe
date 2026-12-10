import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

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

import { SitesPage } from "../components/sites-page";
import { sitesWords } from "../lib/sites-words";
import { SITES_SOURCE } from "./sites-access";
import { resetSitesMock } from "./sites-mock-state";

export const testSitesWords = () =>
  sitesWords({
    network: { "sites-and-cells": readMessages("network/sites-and-cells") },
  });

export function renderSites(search = "", onUrlUpdate?: OnUrlUpdateFunction) {
  const unsaved = createUnsavedStore();
  return renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter
        searchParams={search}
        hasMemory
        onUrlUpdate={onUrlUpdate}
      >
        <SitesPage
          workspaceId={WS}
          words={testSitesWords()}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
}

export function withSites(controls: Partial<MockControls> = {}) {
  setMockControls({ rolePreset: "workspace_admin", ...controls });
}

export function withSitesVariant(
  variant: string,
  controls: Partial<MockControls> = {},
) {
  withSites({ ...controls, variants: { [SITES_SOURCE]: variant } });
}

export function withSitesScenario(
  scenario: MockControls["scenario"],
  controls: Partial<MockControls> = {},
) {
  withSites({ ...controls, overrides: { [SITES_SOURCE]: scenario } });
}

export function resetSites() {
  setMockControls(DEFAULT_CONTROLS);
  resetSitesMock();
}
// Test kit for J9: its words, the page with a toaster, the guard and the address, the workspace admin's controls, and the reset.

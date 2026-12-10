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

import { IntegrationsPage } from "../components/integrations-page";
import { integrationsWords } from "../lib/integrations-words";
import { resetMockApiKeys } from "./api-keys-mock-state";
import {
  INTEGRATIONS_SOURCE,
  resetMockIntegrations,
} from "./integrations-mock-state";

export const testIntegrationsWords = () =>
  integrationsWords({
    settings: { integrations: readMessages("settings/integrations") },
  });

export function renderIntegrations() {
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <IntegrationsPage
        workspaceId={WS}
        words={testIntegrationsWords()}
        access={testAccessWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function withIntegrations(controls: Partial<MockControls> = {}) {
  setMockControls({ rolePreset: "workspace_admin", ...controls });
}

export function withIntegrationsVariant(
  variant: string,
  controls: Partial<MockControls> = {},
) {
  withIntegrations({
    ...controls,
    variants: { [INTEGRATIONS_SOURCE]: variant },
  });
}

export function resetIntegrations() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockIntegrations();
  resetMockApiKeys();
}
// Test kit for J15: its words, the page with a toaster and the guard, the workspace admin's controls, and the reset.

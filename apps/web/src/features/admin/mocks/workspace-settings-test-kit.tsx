import { screen } from "@testing-library/react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import {
  DEFAULT_CONTROLS,
  type Scenario,
  setMockControls,
} from "@/lib/mock/controls";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { WorkspaceSettingsPage } from "../components/workspace-settings-page";
import { workspaceSettingsWords } from "../lib/workspace-settings-words";
import {
  ADMIN_SOURCE,
  resetWorkspaceSettingsMock,
} from "./workspace-settings-mock-state";
import type { WorkspaceSettingsVariant } from "./workspace-settings-variants";

export const testWorkspaceSettingsWords = () =>
  workspaceSettingsWords({
    settings: {
      "workspace-settings": readMessages("settings/workspace-settings"),
    },
  });

type Setup = {
  preset?: string;
  variant?: WorkspaceSettingsVariant;
  scenario?: Scenario;
};

export function renderWorkspaceSettings(setup: Setup = {}) {
  const { preset = "org_admin", variant, scenario } = setup;
  setMockControls({
    rolePreset: preset,
    variants: variant ? { [ADMIN_SOURCE]: variant } : {},
    overrides: scenario ? { [ADMIN_SOURCE]: scenario } : {},
  });
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <WorkspaceSettingsPage
        workspaceId={WS}
        words={testWorkspaceSettingsWords()}
        access={testAccessWords()}
      />
      <Toaster label="Message" regionLabel="Messages" />
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export const textField = (name: string | RegExp) =>
  screen.findByRole("textbox", { name });

export function resetWorkspaceSettings() {
  setMockControls(DEFAULT_CONTROLS);
  resetWorkspaceSettingsMock();
}
// Test kit for J6: its words, the page with a toaster and a guard under a role, variant and scenario, and the reset.

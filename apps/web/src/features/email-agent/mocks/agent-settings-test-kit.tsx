import { NuqsTestingAdapter } from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { dropAllDrafts } from "@/lib/drafts";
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

import { AgentSettingsPage } from "../components/agent-settings-page";
import { agentSettingsWords } from "../lib/agent-settings-words";
import { resetMoreStores } from "../store/sender-allowlist-store";
import { resetMockAgentSettings } from "./agent-settings-mock-state";
import { AGENT_SETTINGS_SOURCE } from "./agent-settings-problems";
import { resetMockApprovers } from "./approvers-mock-state";
import { resetMockQuarantine } from "./quarantine-mock-state";
import { resetMockAllowlist } from "./sender-allowlist-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

export const testAgentSettingsWords = () =>
  agentSettingsWords({ "email-agent": readMessages("settings/email-agent") });

export function asAdmin(more: Partial<MockControls> = {}) {
  setMockControls({ rolePreset: "workspace_admin", release: "mvp", ...more });
}

export function withAgentVariant(variant: string) {
  setMockControls({ variants: { [AGENT_SETTINGS_SOURCE]: variant } });
}

export function renderAgentSettings(search = "") {
  const unsaved = createUnsavedStore();
  const view = renderInPage(
    <UnsavedContext value={unsaved}>
      <NuqsTestingAdapter hasMemory searchParams={search}>
        <AgentSettingsPage
          workspaceId={WS}
          words={testAgentSettingsWords()}
          access={testAccessWords()}
        />
        <Toaster label="Message" regionLabel="Messages" />
      </NuqsTestingAdapter>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}

export function resetAgentSettings() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockAgentSettings();
  resetMockApprovers();
  resetMockAllowlist();
  resetMockQuarantine();
  resetMoreStores();
  dropAllDrafts();
}
// Test kit for J10: its words from settings/email-agent.json, the page with a toaster and a guard, the admin role, and the reset.

import { render, screen, within } from "@testing-library/react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import type { MockControls } from "@/lib/mock/controls";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { WorkspacesPage } from "../components/workspaces-page";
import { organisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import { resetMockOrganisationWorkspaces } from "./organisation-workspaces-mock-state";

export const ORG = ORGANISATION.id;
export const WAIT = { timeout: 5000 };

export const testWorkspacesWords = () =>
  organisationWorkspacesWords({
    workspaces: readMessages("settings/workspaces"),
  });

export function holdControls(controls: Partial<MockControls> = {}) {
  Element.prototype.scrollIntoView ??= () => undefined;
  resetMockOrganisationWorkspaces();
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    ...controls,
  });
}

export function renderWorkspaces() {
  return render(
    <SessionProvider>
      <ToastProvider>
        <StoreRegistryProvider scope={`organisation:${ORG}`}>
          <SessionScopeProvider scope={{ organisationId: ORG }}>
            <main>
              <WorkspacesPage
                organisationId={ORG}
                words={testWorkspacesWords()}
                access={testAccessWords()}
              />
            </main>
            <Toaster label="Message" regionLabel="Messages" />
          </SessionScopeProvider>
        </StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
}

export async function rowOf(name: string) {
  const table = await screen.findByRole("table", {}, WAIT);
  const cell = await within(table).findByText(name, {}, WAIT);
  return cell.closest("tr") as HTMLElement;
}
// Test kit for I1: its words from the message file, the org admin's controls, and the page in its organisation scope.

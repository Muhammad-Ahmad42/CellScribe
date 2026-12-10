import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";

import { DeploymentPage } from "../components/deployment-page";
import { deploymentWords } from "../lib/deployment-words";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const file = join(process.cwd(), "messages", "en", "admin", "deployment.json");

export const testDeploymentWords = deploymentWords({
  admin: { deployment: JSON.parse(readFileSync(file, "utf8")) },
});

export function setDeploymentControls(next: Partial<MockControls> = {}) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    release: "v1",
    ...next,
  });
}

let visit = 0;

export function renderDeployment(me: Me = meFixtures.orgAdminSelfHosted) {
  const fake = fakeSession(me);
  visit += 1;
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <StoreRegistryProvider scope={`organisation:${ORGANISATION.id}:${visit}`}>
        <SessionScopeProvider scope={{ organisationId: ORGANISATION.id }}>
          <DeploymentPage
            words={testDeploymentWords}
            access={testAccessWords()}
          />
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
}
// Test kit for J17: the real words, the mock controls at V1 for an organisation admin, and the page inside an organisation's providers.

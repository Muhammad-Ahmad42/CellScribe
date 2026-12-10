import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";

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

import { rolesWords } from "../lib/roles-words";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const roles: unknown = JSON.parse(
  readFileSync(
    join(process.cwd(), "messages", "en", "settings", "roles.json"),
    "utf8",
  ),
);

export const testRolesWords = rolesWords({ settings: { roles } });
export const testRolesAccess = testAccessWords();

export function setRolesControls(next: Partial<MockControls> = {}) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    release: "mvp",
    ...next,
  });
}

let visit = 0;

export function renderRoles(ui: ReactElement, me: Me = meFixtures.orgAdmin) {
  const fake = fakeSession(me);
  visit += 1;
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <StoreRegistryProvider scope={`organisation:${ORGANISATION.id}:${visit}`}>
        <SessionScopeProvider scope={{ organisationId: ORGANISATION.id }}>
          {ui}
        </SessionScopeProvider>
      </StoreRegistryProvider>
    </SessionProvider>,
  );
}
// Test kit for J4: the real words, the mock controls at the MVP release, and an organisation page's providers.

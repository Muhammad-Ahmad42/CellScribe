import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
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
import { ToastProvider } from "@/lib/toasts";

import { LicencePage } from "../components/licence-page";
import { licenceWords } from "../lib/licence-words";
import { resetMockLicence } from "./licence-mock-state";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const file = join(process.cwd(), "messages", "en", "admin", "licence.json");

export const testLicenceWords = licenceWords({
  admin: { licence: JSON.parse(readFileSync(file, "utf8")) },
});

export function setLicenceControls(next: Partial<MockControls> = {}) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    release: "v1",
    ...next,
  });
}

export function withLicenceVariant(variant: string) {
  setLicenceControls({ variants: { admin: variant } });
}

export function resetLicence() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockLicence();
}

export function licenceFile(name: string, bytes = 2048): File {
  const type = name.endsWith(".json") ? "application/json" : "text/plain";
  const made = new File(["{}"], name, { type });
  Object.defineProperty(made, "size", { value: bytes });
  return made;
}

let visit = 0;

export function renderLicence(me: Me = meFixtures.orgAdmin) {
  const fake = fakeSession(me);
  visit += 1;
  return render(
    <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
      <ToastProvider>
        <StoreRegistryProvider
          scope={`organisation:${ORGANISATION.id}:${visit}`}
        >
          <SessionScopeProvider scope={{ organisationId: ORGANISATION.id }}>
            <LicencePage words={testLicenceWords} access={testAccessWords()} />
            <Toaster label="Message" regionLabel="Messages" />
          </SessionScopeProvider>
        </StoreRegistryProvider>
      </ToastProvider>
    </SessionProvider>,
  );
}
// Test kit for J19: the real words, the mock controls at V1 for an organisation admin, files to choose, and the page in its providers.

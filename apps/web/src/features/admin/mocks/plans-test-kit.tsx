import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
import { type Me, SessionProvider, SessionScopeProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { PlansPage } from "../components/plans-page";
import { plansWords } from "../lib/plans-words";
import { resetMockPlans } from "./plans-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => undefined;
Element.prototype.releasePointerCapture ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const file = join(process.cwd(), "messages", "en", "admin", "plans.json");

export const testPlansWords = plansWords({
  admin: { plans: JSON.parse(readFileSync(file, "utf8")) },
});

export function setPlansControls(next: Partial<MockControls> = {}) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    rolePreset: "org_admin",
    release: "v1",
    ...next,
  });
}

export const withVariant = (variant: string): Partial<MockControls> => ({
  variants: { admin: variant },
});

export function resetPlans() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockPlans();
}

type Options = {
  me?: Me;
  search?: string;
  onUrlUpdate?: OnUrlUpdateFunction;
};

let visit = 0;

export function renderPlans({
  me = meFixtures.orgAdminSaas,
  search = "",
  onUrlUpdate,
}: Options = {}) {
  const fake = fakeSession(me);
  visit += 1;
  return render(
    <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
      <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
        <ToastProvider>
          <UnsavedContext value={createUnsavedStore()}>
            <StoreRegistryProvider
              scope={`organisation:${ORGANISATION.id}:${visit}`}
            >
              <SessionScopeProvider scope={{ organisationId: ORGANISATION.id }}>
                <PlansPage words={testPlansWords} access={testAccessWords()} />
                <Toaster label="Message" regionLabel="Messages" />
              </SessionScopeProvider>
            </StoreRegistryProvider>
          </UnsavedContext>
        </ToastProvider>
      </SessionProvider>
    </NuqsTestingAdapter>,
  );
}
// Test kit for J18: the real words, the mock controls at V1 for an organisation admin, and the page with its toaster and guard.

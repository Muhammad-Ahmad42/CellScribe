import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { Toaster } from "@/components/feedback/toaster";
import { dropAllDrafts } from "@/lib/drafts";
import { readDraft } from "@/lib/drafts/draft-storage";
import {
  DEFAULT_CONTROLS,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import {
  NORTH,
  ORGANISATION,
  ORGANISATION_ADMIN,
} from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { SsoPage } from "../components/sso-page";
import { SSO_DRAFT } from "../hooks/use-sso-form";
import { ssoWords } from "../lib/sso-words";
import { resetMockSso, SSO_SOURCE } from "./sso-mock-state";

Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const json = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), "messages", "en", `${name}.json`), "utf8"),
  );

export const testSsoWords = () => ssoWords({ sso: json("settings/sso") });

export const SECRET = "typed-secret-value-9f3";

export const ssoDraftText = () =>
  readDraft({
    user: ORGANISATION_ADMIN.id,
    scope: `organisation ${ORGANISATION.id}`,
    form: SSO_DRAFT,
  });

export function withSso(next: Partial<MockControls> = {}) {
  resetMockSso();
  setMockControls({
    ...DEFAULT_CONTROLS,
    workspaceId: NORTH.id,
    rolePreset: "org_admin",
    release: "v1",
    ...next,
  });
}

export const withSsoVariant = (variant: string) =>
  withSso({ variants: { [SSO_SOURCE]: variant } });

export function resetSso() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockSso();
  dropAllDrafts();
  vi.restoreAllMocks();
}

export function renderSso() {
  const me = buildMe({
    preset: "org_admin",
    workspaceId: NORTH.id,
    release: "v1",
  });
  const fake = fakeSession(me);
  const unsaved = createUnsavedStore();
  const scope = { organisationId: ORGANISATION.id };
  const view = render(
    <UnsavedContext value={unsaved}>
      <SessionProvider service={fake.service} initial={{ me, status: "ready" }}>
        <ToastProvider>
          <StoreRegistryProvider scope={`organisation:${ORGANISATION.id}`}>
            <SessionScopeProvider scope={scope}>
              <SsoPage words={testSsoWords()} access={testAccessWords()} />
            </SessionScopeProvider>
          </StoreRegistryProvider>
          <Toaster label="Message" regionLabel="Messages" />
        </ToastProvider>
      </SessionProvider>
    </UnsavedContext>,
  );
  return { ...view, unsaved };
}
// Test kit for J5: its real words, the mock controls for an organisation admin on V1, and the page in an organisation's providers.

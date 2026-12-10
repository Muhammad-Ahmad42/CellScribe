import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import { messagesOf } from "@/components/overlays/message-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { PublicSettingsProvider, SessionProvider } from "@/lib/session";
import type { SessionData } from "@/lib/session";
import { publicSettingsV1 } from "@/lib/session/mocks/public-settings.fixtures";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { expiredWords } from "../lib/expired-words";
import { failedWords } from "../lib/failed-words";
import { forgotWords } from "../lib/forgot-words";
import { invitationWords } from "../lib/invitation-words";
import { passwordWords } from "../lib/password-words";
import { resetWords } from "../lib/reset-words";
import { verifyWords } from "../lib/verify-words";
import { resetMockInvitations } from "./invitation-answers";
import { resetMockCredentials } from "./mock-credentials";
import { resetMockSession } from "@/lib/session/mocks/mock-session-times";

const auth = messagesOf("auth");
const states = messagesOf("states");

export const words = {
  invitation: invitationWords(auth),
  password: passwordWords(auth),
  verify: verifyWords(auth),
  forgot: forgotWords(auth),
  reset: resetWords(auth),
  expired: expiredWords(auth),
  failed: failedWords(auth),
};

export const access = {
  cause: {
    timeout: String(states("cause.timeout")),
    network: String(states("cause.network")),
    server: String(states("cause.server")),
    rateLimited: String(states("cause.rateLimited")),
  },
  reference: String(states("reference")),
  retry: String(states("retry")),
};

export function resetAccountMocks() {
  setMockControls(DEFAULT_CONTROLS);
  resetMockCredentials();
  resetMockInvitations();
  resetMockSession();
}

export function renderAuth(
  node: ReactNode,
  session?: Partial<SessionData>,
  scope = "auth-test",
) {
  render(
    <SessionProvider initial={session}>
      <PublicSettingsProvider
        service={{ getPublicSettings: async () => publicSettingsV1 }}
      >
        <ToastProvider>
          <StoreRegistryProvider scope={scope}>{node}</StoreRegistryProvider>
        </ToastProvider>
      </PublicSettingsProvider>
    </SessionProvider>,
  );
  return userEvent.setup();
}
// Test kit for A2 to A7: their real words, a reset of every account mock, and the providers a card needs around it.

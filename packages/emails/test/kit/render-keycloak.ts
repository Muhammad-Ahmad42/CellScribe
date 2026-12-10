import { vi } from "vitest";
import { buildTheme } from "../../src/keycloak/build-theme.ts";
import { messageEntries, tokenisedMessages } from "../../src/keycloak/message-entries.ts";
import { SENTINEL_PROPS } from "../../src/keycloak/theme-emails.ts";
import * as actual from "../../src/messages.ts";

const MESSAGES_MODULE = "../../src/messages.ts";

export async function renderKeycloakTheme(): Promise<Map<string, string>> {
  const tokens = tokenisedMessages(actual.messages, messageEntries(actual.messages));
  vi.resetModules();
  vi.doMock(MESSAGES_MODULE, () => ({ ...actual, messages: tokens }));
  try {
    const { renderEmail } = await import("../../src/render-email.tsx");
    const { verifyEmailTemplate } = await import("../../emails/verify-email.tsx");
    const { passwordResetTemplate } = await import("../../emails/password-reset.tsx");
    const [verifyEmail, passwordReset] = await Promise.all([renderEmail(verifyEmailTemplate, SENTINEL_PROPS), renderEmail(passwordResetTemplate, SENTINEL_PROPS)]);
    return buildTheme(actual.messages, { verifyEmail, passwordReset });
  } finally {
    vi.doUnmock(MESSAGES_MODULE);
    vi.resetModules();
  }
}
// Renders M2 and M3 with each message swapped for its token, then builds the Keycloak theme from those renders.

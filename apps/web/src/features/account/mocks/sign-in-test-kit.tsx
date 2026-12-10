import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuthFooter } from "@/components/layout/auth-footer";
import { messagesOf } from "@/components/overlays/message-test-kit";
import { PublicSettingsProvider } from "@/lib/session";
import {
  publicSettingsMvp,
  publicSettingsV1,
} from "@/lib/session/mocks/public-settings.fixtures";
import { StoreRegistryProvider } from "@/lib/store";

import { SignInCard } from "../components/sign-in-card";
import { signInWords } from "../lib/sign-in-words";

export const testSignInWords = signInWords(messagesOf("auth"));

const footer = messagesOf("auth");
const FOOTER = {
  invitationOnly: String(footer("footer.invitationOnly")),
  serviceStatus: String(footer("footer.serviceStatus")),
  privacy: String(footer("footer.privacy")),
};

export const settingsLoaded = () =>
  screen.findByRole("link", { name: FOOTER.privacy });

export function signInTree({ singleSignOn = true } = {}) {
  const settings = singleSignOn ? publicSettingsV1 : publicSettingsMvp;
  const service = { getPublicSettings: async () => settings };
  return (
    <PublicSettingsProvider service={service}>
      <StoreRegistryProvider scope="sign-in">
        <SignInCard words={testSignInWords} />
        <AuthFooter words={FOOTER} />
      </StoreRegistryProvider>
    </PublicSettingsProvider>
  );
}

export function renderSignIn(options: { singleSignOn?: boolean } = {}) {
  render(signInTree(options));
  return userEvent.setup();
}

export const emailInput = () =>
  screen.getByRole("textbox", { name: testSignInWords.email });

export const passwordInput = () =>
  screen.getByLabelText(testSignInWords.password, { selector: "input" });

export const submitButton = () =>
  screen.getByRole("button", { name: testSignInWords.submit });

export async function typeAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  email: string,
  password: string,
) {
  if (email) await user.type(emailInput(), email);
  if (password) await user.type(passwordInput(), password);
  await user.click(submitButton());
}
// Test kit for A1: its real words, the card over a store registry and stated public settings, its fields and a typed submit.

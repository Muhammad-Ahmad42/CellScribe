export type KeycloakNamespace = "verifyEmail" | "passwordReset";

export interface KeycloakEmail {
  label: "M2" | "M3";
  template: "email-verification" | "password-reset";
  namespace: KeycloakNamespace;
  subjectKey: string;
  assigns: readonly string[];
  args: Readonly<Record<string, string>>;
}

export const KEYCLOAK_EMAILS: readonly KeycloakEmail[] = [
  {
    label: "M2",
    template: "email-verification",
    namespace: "verifyEmail",
    subjectKey: "emailVerificationSubject",
    assigns: ["<#assign hours = (linkExpiration / 60)?round?c>"],
    args: { email: "user.email", hours: "hours" },
  },
  {
    label: "M3",
    template: "password-reset",
    namespace: "passwordReset",
    subjectKey: "passwordResetSubject",
    assigns: ["<#assign minutes = linkExpiration?c>"],
    args: { email: "user.email", minutes: "minutes" },
  },
];

export const FRAME_KEYS = ["brand", "copyLink", "repliesNotRead", "sentBy"] as const;

export const SENTINEL_LINK = "https://kcsentinel.invalid/action-link";

export const SENTINEL_PROPS = { email: "kcsentinel@example.invalid", link: SENTINEL_LINK, linkLifetime: 60, hasLogo: false };

export const LENGTH_SAMPLE: Readonly<Record<string, string>> = { email: "", hours: "24", minutes: "60" };

export const THEME_FILES = {
  theme: "theme.properties",
  bundle: "messages/messages_en.properties",
  html: (email: KeycloakEmail) => `html/${email.template}.ftl`,
  text: (email: KeycloakEmail) => `text/${email.template}.ftl`,
};
// The emails Keycloak sends (M2, M3): template name, subject key, lifetime words and the FTL value of each placeholder.

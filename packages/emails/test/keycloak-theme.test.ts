import { beforeAll, describe, expect, it } from "vitest";
import { passwordResetTemplate } from "../emails/password-reset.tsx";
import { verifyEmailTemplate } from "../emails/verify-email.tsx";
import { passwordResetFixtures } from "../fixtures/password-reset.ts";
import { verifyEmailFixtures } from "../fixtures/verify-email.ts";
import { toFtl } from "../src/keycloak/ftl.ts";
import { messageEntries } from "../src/keycloak/message-entries.ts";
import { KEYCLOAK_EMAILS } from "../src/keycloak/theme-emails.ts";
import { messages } from "../src/messages.ts";
import { renderEmail } from "../src/render-email.tsx";
import { fillFtl, parseBundle } from "./kit/fill-ftl.ts";
import { renderKeycloakTheme } from "./kit/render-keycloak.ts";

const THEME_DIR = "../../../infra/keycloak/themes/cellscribe/email";
const REACT_APOSTROPHE = /&#x27;/g;

let theme: Map<string, string>;

beforeAll(async () => {
  theme = await renderKeycloakTheme();
});

const file = (path: string): string => theme.get(path) ?? "";

describe("M2 and M3 Keycloak theme", () => {
  it("M2 and M3 Keycloak theme has no drift", async () => {
    expect([...theme.keys()].sort()).toEqual([
      "html/email-verification.ftl",
      "html/password-reset.ftl",
      "messages/messages_en.properties",
      "text/email-verification.ftl",
      "text/password-reset.ftl",
      "theme.properties",
    ]);
    for (const [path, content] of theme) await expect(content, path).toMatchFileSnapshot(`${THEME_DIR}/${path}`);
  });

  it("M2 from the theme renders the same email as React", async () => {
    const props = verifyEmailFixtures.default;
    const values = { link: props.link, "user.email": props.email, hours: String(Math.round(props.linkLifetime / 60)) };
    const react = await renderEmail(verifyEmailTemplate, { ...props, hasLogo: false });
    const bundle = parseBundle(file("messages/messages_en.properties"));
    expect(fillFtl(file("html/email-verification.ftl"), bundle, values, true)).toBe(react.html.replace(REACT_APOSTROPHE, "&#39;"));
    expect(fillFtl(file("text/email-verification.ftl"), bundle, values, false).trim()).toBe(react.text);
  });

  it("M3 from the theme renders the same email as React", async () => {
    const props = passwordResetFixtures.default;
    const values = { link: props.link, "user.email": props.email, minutes: String(props.linkLifetime) };
    const react = await renderEmail(passwordResetTemplate, { ...props, hasLogo: false });
    const bundle = parseBundle(file("messages/messages_en.properties"));
    expect(fillFtl(file("html/password-reset.ftl"), bundle, values, true)).toBe(react.html.replace(REACT_APOSTROPHE, "&#39;"));
    expect(fillFtl(file("text/password-reset.ftl"), bundle, values, false).trim()).toBe(react.text);
  });

  it("M2 and M3 take their subject from Keycloak's own subject keys", () => {
    const bundle = parseBundle(file("messages/messages_en.properties"));
    expect(bundle.get("emailVerificationSubject")).toBe("Confirm your email for CellScribe");
    expect(bundle.get("passwordResetSubject")).toBe("Reset your CellScribe password");
    expect(file("html/email-verification.ftl")).toContain('<title>${msg("emailVerificationSubject")}</title>');
  });

  it("M2 and M3 word the lifetime in hours and minutes, with the bundle's numbered placeholders", () => {
    const bundle = parseBundle(file("messages/messages_en.properties"));
    expect(bundle.get("cellscribeVerifyEmailLifetime")).toBe("The link works once, for {0} hours. If it has expired, sign in to get a new one.");
    expect(bundle.get("cellscribePasswordResetLifetime")).toContain("for {0} minutes. When you save a new password, you''re signed out");
    expect(file("html/email-verification.ftl")).toContain("<#assign hours = (linkExpiration / 60)?round?c>");
    expect(file("text/password-reset.ftl")).toContain('${msg("cellscribePasswordResetIntro", user.email)}');
  });

  it("M2 and M3 carry the brand as text only, with auto-escaping on", () => {
    for (const email of KEYCLOAK_EMAILS) {
      const html = file(`html/${email.template}.ftl`);
      expect(html.startsWith('<#ftl output_format="HTML">\n')).toBe(true);
      expect(html).not.toContain("<img");
      expect(html).not.toContain("?no_esc");
      expect(html).toContain('href="${link}"');
    }
  });

  it("refuses a render that holds FTL syntax", () => {
    const [email] = KEYCLOAK_EMAILS;
    if (email === undefined) throw new Error("No Keycloak email");
    expect(() => toFtl("<p>${user.password}</p>", messageEntries(messages), email, "HTML", "x")).toThrow(/FTL syntax/);
  });
});
// The Keycloak theme for M2 and M3: no drift from the committed files, the same email as React's render, bundle keys and escaping.

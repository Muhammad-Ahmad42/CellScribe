import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { routeAccess } from "@/lib/navigation";
import { inOrganisation, preset } from "@/lib/navigation/mocks/nav-test-kit";

import {
  renderSso,
  resetSso,
  SECRET,
  ssoDraftText,
  testSsoWords,
  withSso,
  withSsoVariant,
} from "../mocks/sso-test-kit";
import { ssoService } from "../services";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/single-sign-on",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testSsoWords();

beforeEach(() => withSso());

afterEach(() => {
  cleanup();
  resetSso();
  push.mockReset();
});

const field = (name: string) => screen.findByRole("textbox", { name });
const button = (name: string) => screen.findByRole("button", { name });

async function addDomainAndSave(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await field("Email domains"), ", extra.example");
  await user.click(await button(words.save));
}

describe("J5 Single sign-on states", () => {
  it("J5 is not found with the flag off", () => {
    const entry = navEntry("organisation.singleSignOn");
    expect(entry.flag).toBe("single_sign_on");
    const off = inOrganisation(preset("org_admin", "mvp"));
    expect(routeAccess(entry, off)).toBe("missing");
    expect(routeAccess(entry, inOrganisation(preset("org_admin")))).toBe(
      "allowed",
    );
  });

  it("J5 shows its states", async () => {
    withSso({ scenario: "empty" });
    renderSso();
    expect(await screen.findByText(words.mapping.emptyTitle)).toBeVisible();
    expect(screen.getByText(words.mapping.emptyLine)).toBeVisible();
    expect(screen.getByText(words.lastTest.none)).toBeVisible();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(document.querySelector("input[type='password']")).not.toBeNull();
    cleanup();
    resetSso();
    withSsoVariant("ssoLastTestFailed");
    renderSso();
    expect(
      await screen.findByText(/^Last test failed · 20 Nov 2026 · 06:02/),
    ).toBeVisible();
  });

  it("J5 says what failed when it cannot load", async () => {
    withSso({ scenario: "error" });
    renderSso();
    expect(await screen.findByText(words.errorTitle)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("J5 shows Access denied on a 403", async () => {
    withSso({ scenario: "no_permission" });
    renderSso();
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeInTheDocument();
  });

  it("J5 asks for a fresh check and keeps what was typed", async () => {
    withSsoVariant("ssoMfaRequired");
    const user = userEvent.setup();
    renderSso();
    await addDomainAndSave(user);
    expect(await screen.findByText(words.fresh.mfaLead)).toBeVisible();
    expect(await field("Email domains")).toHaveValue(
      "sampletelecom.example, extra.example",
    );
    await user.click(await button(words.fresh.verify));
    expect(push).toHaveBeenCalledWith(expect.stringContaining("returnTo"));
    expect(ssoDraftText()).toContain("extra.example");
  });

  it("J5 says to test first when the save is refused", async () => {
    withSsoVariant("ssoNotTested");
    const user = userEvent.setup();
    renderSso();
    await addDomainAndSave(user);
    expect(await screen.findByText(words.banners.notTested)).toBeVisible();
    expect(await field("Email domains")).toHaveValue(
      "sampletelecom.example, extra.example",
    );
  });

  it("J5 keeps its values when the settings changed elsewhere", async () => {
    withSsoVariant("ssoChanged");
    const user = userEvent.setup();
    renderSso();
    await addDomainAndSave(user);
    expect(await screen.findByText(words.banners.changed)).toBeVisible();
    expect(await field("Email domains")).toHaveValue(
      "sampletelecom.example, extra.example",
    );
  });
});

describe("J5 secret", () => {
  it("J5 never shows a secret after a save", async () => {
    withSso({ scenario: "empty" });
    const save = vi.spyOn(ssoService, "save");
    const user = userEvent.setup();
    renderSso();
    await user.type(await field("Issuer address"), "https://login.acme.test");
    await user.type(await field("Client ID"), "acme-client");
    const secret = await screen.findByLabelText(words.connection.secret);
    await user.type(secret, SECRET);
    await waitFor(() => expect(ssoDraftText() ?? "").toContain("acme-client"));
    expect(ssoDraftText()).not.toContain(SECRET);
    await user.type(await field("Email domains"), "acme.test");
    await user.click(screen.getByRole("switch"));
    await user.click(await button(words.test));
    await screen.findByText(/^Test passed/);
    await user.click(await button(words.save));
    expect(await screen.findByText(words.toasts.saved)).toBeInTheDocument();
    expect(save.mock.calls[0]?.[1].client_secret).toBe(SECRET);
    expect(screen.getByText(words.connection.secretSaved)).toBeVisible();
    expect(screen.getByText(words.connection.secretKept)).toBeVisible();
    expect(document.body.innerHTML).not.toContain(SECRET);
    expect(screen.queryByDisplayValue(SECRET)).toBeNull();
    expect(ssoDraftText() ?? "").not.toContain(SECRET);
  });
});
// J5's state tests (J5 §8, §13): the flag, empty, failed-test, error and 403, the fresh check, refusals, and the secret after a save.

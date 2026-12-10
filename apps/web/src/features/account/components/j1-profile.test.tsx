import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  renderProfile,
  resetProfile,
  testProfileWords,
  withProfileVariant,
} from "../mocks/profile-test-kit";
import { profileService } from "../services";

const words = testProfileWords();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetProfile();
});

const nameField = () => screen.findByRole("textbox", { name: "Your name" });

async function typeName(value: string) {
  const user = userEvent.setup();
  const field = await nameField();
  await user.clear(field);
  if (value) await user.type(field, value);
  return { user, field };
}

const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Save changes" }));

describe("J1 Profile", () => {
  it("J1 shows the profile with its help text", async () => {
    const { container } = renderProfile();
    expect(await nameField()).toHaveValue("Muhammad Aziz");
    const email = screen.getByRole("textbox", { name: "Work email" });
    expect(email).toHaveValue("muhammad.aziz@example.com");
    expect(email).toHaveAttribute("readonly");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Profile",
    );
    for (const line of [
      words.line,
      words.details.emailHelp,
      words.details.languageHelp,
      words.appearance.themeHelp,
      words.appearance.solidHelp,
      words.signIn.passwordLine,
    ]) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    const theme = screen.getByRole("group", { name: "Theme" });
    expect(
      within(theme)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["Light", "Dark"]);
    expect(
      screen.getByRole("switch", { name: "Solid surfaces" }),
    ).toBeVisible();
    for (const name of ["Details", "Appearance", "How you sign in"]) {
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }
    expect(container.querySelector("input[type=password]")).toBeNull();
  });

  it("J1 saves the name and updates the avatar", async () => {
    const spy = vi.spyOn(profileService, "updateProfile");
    renderProfile();
    expect(await screen.findByTestId("avatar")).toHaveTextContent("MA");
    const { user } = await typeName("Ada Lovelace");
    await save(user);
    expect(await screen.findByText("Profile saved")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    const [body, options] = spy.mock.calls[0] ?? [];
    expect(body).toEqual({ display_name: "Ada Lovelace" });
    expect(options?.idempotencyKey).toEqual(expect.any(String));
    expect(options?.ifMatch).toBe('"1"');
    await waitFor(() =>
      expect(screen.getByTestId("avatar")).toHaveTextContent("AL"),
    );
  });

  it("J1 shows each field message under its field", async () => {
    renderProfile();
    const { user, field } = await typeName("");
    await save(user);
    expect(await screen.findByText("Enter your name")).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(field).toHaveFocus());
    await user.type(field, "A");
    await save(user);
    expect(await screen.findByText("Use 2 to 80 characters")).toBeVisible();
    expect(field).toHaveValue("A");
  });

  it("J1 shows the server's 422 under the name", async () => {
    withProfileVariant("profileSaveInvalid");
    renderProfile();
    const { user, field } = await typeName("Ada Lovelace");
    await save(user);
    expect(await screen.findByText("Use 2 to 80 characters")).toBeVisible();
    expect(field).toHaveValue("Ada Lovelace");
  });

  it("J1 keeps typed values after a server error", async () => {
    withProfileVariant("profileSaveError");
    const spy = vi.spyOn(profileService, "updateProfile");
    renderProfile();
    const { user, field } = await typeName("Ada Lovelace");
    await save(user);
    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent(words.banners.saveFailed);
    expect(field).toHaveValue("Ada Lovelace");
    await save(user);
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    const keys = spy.mock.calls.map(([, options]) => options.idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
  });

  it("J1 locks the form when the account can't be changed", async () => {
    withProfileVariant("profileSaveForbidden");
    renderProfile();
    const { user, field } = await typeName("Ada Lovelace");
    await save(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      words.banners.forbidden,
    );
    expect(field).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("J1 shows the rate limit as an alert toast", async () => {
    withProfileVariant("profileSaveRateLimited");
    renderProfile();
    const { user } = await typeName("Ada Lovelace");
    await save(user);
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeInTheDocument();
  });
});
// Unit tests of J1 (J1 §13, criteria 1 to 4): the page and its copy, the save with its key, the field rules and the refusals.

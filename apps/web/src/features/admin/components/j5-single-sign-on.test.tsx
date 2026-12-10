import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderSso,
  resetSso,
  ssoDraftText,
  testSsoWords,
  withSso,
  withSsoVariant,
} from "../mocks/sso-test-kit";
import { ssoService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/single-sign-on",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testSsoWords();

beforeEach(() => withSso());

afterEach(() => {
  cleanup();
  resetSso();
});

const field = (name: string) => screen.findByRole("textbox", { name });
const button = (name: string) => screen.findByRole("button", { name });

describe("J5 Single sign-on", () => {
  it("J5 loads the settings and hides the secret", async () => {
    renderSso();
    expect(await field("Issuer address")).toHaveValue(
      "https://login.example.com/realms/ops",
    );
    expect(await field("Client ID")).toHaveValue("cellscribe-sample-telecom");
    expect(screen.getByText(words.connection.secretSaved)).toBeVisible();
    expect(screen.getByText(words.connection.secretKept)).toBeVisible();
    expect(document.querySelector("input[type='password']")).toBeNull();
    expect(await field("Directory group, row 1")).toHaveValue(
      "CellScribe-Engineers",
    );
    expect(await field("Directory group, row 2")).toHaveValue(
      "CellScribe-Managers",
    );
    expect(
      screen.getByText("Last test passed · 20 Nov 2026 · 06:02 (Asia/Riyadh)"),
    ).toBeVisible();
    expect(screen.getByText("sampletelecom.example")).toBeVisible();
  });

  it("J5 tests the connection and shows the result", async () => {
    const test = vi.spyOn(ssoService, "test");
    const user = userEvent.setup();
    renderSso();
    await user.click(await button(words.test));
    expect(
      await screen.findByText(
        "Test passed. The directory answered and returned 6 groups.",
      ),
    ).toBeVisible();
    const [, body] = test.mock.calls[0] ?? [];
    expect(body).toEqual({
      protocol: "oidc",
      provider_url: "https://login.example.com/realms/ops",
      client_id: "cellscribe-sample-telecom",
    });
    expect(body).not.toHaveProperty("client_secret");
  });

  it("J5 shows a failed test with the provider's reason", async () => {
    withSsoVariant("ssoTestFails");
    const user = userEvent.setup();
    renderSso();
    await user.click(await button(words.test));
    expect(
      await screen.findByText(
        "Test failed. The directory refused the client ID.",
      ),
    ).toBeVisible();
    expect(await field("Client ID")).toHaveValue("cellscribe-sample-telecom");
  });

  it("J5 validates and saves", async () => {
    const save = vi.spyOn(ssoService, "save");
    const user = userEvent.setup();
    renderSso();
    const address = await field("Issuer address");
    await user.clear(address);
    await user.click(await button(words.save));
    expect(await screen.findByText(words.problems.providerUrl)).toBeVisible();
    expect(save).not.toHaveBeenCalled();
    await user.type(address, "https://login.example.com/realms/ops");
    await user.type(await field("Email domains"), ", extra.example");
    await user.click(await button(words.save));
    expect(await screen.findByText(words.toasts.saved)).toBeInTheDocument();
    const [, body, options] = save.mock.calls[0] ?? [];
    expect(options?.ifMatch).toBe('"4"');
    expect(body?.domains).toEqual(["sampletelecom.example", "extra.example"]);
    expect(body).not.toHaveProperty("client_secret");
    expect(screen.queryByText(words.unsaved)).toBeNull();
  });

  it("J5 adds and removes mappings", async () => {
    const user = userEvent.setup();
    renderSso();
    await user.click(await button(words.mapping.add));
    const added = await field("Directory group, row 3");
    await waitFor(() => expect(added).toHaveFocus());
    await user.type(added, "CellScribe-Engineers");
    await user.click(await button(words.save));
    expect(await screen.findByText(words.problems.duplicate)).toBeVisible();
    expect(screen.getByText(words.problems.role)).toBeVisible();
    const removes = await screen.findAllByRole("button", {
      name: "Remove the mapping for CellScribe-Engineers",
    });
    expect(removes).toHaveLength(2);
    await user.click(removes.at(-1) as HTMLElement);
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: /Remove the mapping/ }),
      ).toHaveLength(2),
    );
    expect(
      within(
        screen.getByRole("region", { name: words.mapping.title }),
      ).getByRole("status"),
    ).toHaveTextContent(words.mapping.removed);
    expect(await button(words.mapping.add)).toHaveFocus();
  });

  it("J5 warns about unsaved changes", async () => {
    const user = userEvent.setup();
    const { unsaved } = renderSso();
    expect(screen.queryByText(words.unsaved)).toBeNull();
    await user.type(await field("Email domains"), ", extra.example");
    expect(await screen.findByText(words.unsaved)).toBeVisible();
    expect(unsaved.getState().dirty.size).toBe(1);
    expect(ssoDraftText() ?? "").toContain("extra.example");
  });
});
// J5's unit tests (J5 §13): the saved settings and hidden secret, the test, the save, mappings and the unsaved-changes guard.

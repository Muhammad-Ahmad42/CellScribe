import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { newKeyOnce } from "../mocks/api-keys.fixtures";
import {
  renderIntegrations,
  resetIntegrations,
  testIntegrationsWords,
  withIntegrations,
  withIntegrationsVariant,
} from "../mocks/integrations-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/sample/settings/integrations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testIntegrationsWords();

const card = (name: string) => screen.findByRole("region", { name });

beforeEach(() => withIntegrations());

afterEach(() => {
  cleanup();
  resetIntegrations();
});

const tomorrowPlus = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function openCreate() {
  const user = userEvent.setup();
  renderIntegrations();
  await card("API keys");
  await user.click(screen.getByRole("button", { name: "Create a key" }));
  return user;
}

async function fillKey(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("textbox", { name: "Key name" }), "Planner");
  await user.click(screen.getByRole("checkbox", { name: "Read issues" }));
  await user.type(screen.getByLabelText("Expires on"), tomorrowPlus(30));
}

describe("J15 Integrations API keys", () => {
  it("J15 validates the new key", async () => {
    const user = await openCreate();
    await user.click(screen.getByRole("button", { name: "Create key" }));
    expect(await screen.findByText(words.create.nameMissing)).toBeVisible();
    expect(screen.getByText(words.create.scopesMissing)).toBeVisible();
    expect(screen.getByText(words.create.expiryInvalid)).toBeVisible();
    await user.type(screen.getByLabelText("Expires on"), "2020-01-01");
    await user.click(screen.getByRole("button", { name: "Create key" }));
    expect(screen.getAllByText(words.create.expiryInvalid)).toHaveLength(1);
  });

  it("J15 shows a new key once", async () => {
    const user = await openCreate();
    await fillKey(user);
    await user.click(screen.getByRole("button", { name: "Create key" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByDisplayValue(newKeyOnce)).toBeInTheDocument();
    expect(dialog).toHaveTextContent("It won't be shown again.");
    expect(screen.getByText("Key created · Planner")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: words.fresh.done }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByDisplayValue(newKeyOnce)).toBeNull();
    expect(document.body).not.toHaveTextContent(newKeyOnce);
    const keys = await card("API keys");
    expect(within(keys).getAllByText("Planner").length).toBeGreaterThan(0);
  });

  it("J15 respects the capabilities", async () => {
    withIntegrations({ rolePreset: "manager" });
    renderIntegrations();
    await card("Ticketing");
    const connect = screen.getByRole("button", {
      name: words.cards.connectTicketing,
    });
    expect(connect).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("button", { name: "Test Transport team Jira" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("region", { name: "API keys" })).toBeNull();
  });

  it("J15 isolates a failing section", async () => {
    withIntegrationsVariant("apiKeysListError");
    renderIntegrations();
    expect(await screen.findByText(words.keysFailed)).toBeVisible();
    expect(await card("Ticketing")).toHaveTextContent(
      "North region ServiceNow",
    );
    cleanup();
    withIntegrationsVariant("integrationsListError");
    renderIntegrations();
    expect((await screen.findAllByText(words.cards.loadFailed)).length).toBe(2);
    expect(await card("API keys")).toHaveTextContent(
      "Operations agent platform",
    );
  });

  it("J15 revokes a key after confirming", async () => {
    const user = userEvent.setup();
    renderIntegrations();
    await card("API keys");
    const [opener] = screen.getAllByRole("button", {
      name: "Revoke the key Reporting notebook",
    });
    await user.click(opener as HTMLElement);
    const dialog = await screen.findByRole("alertdialog");
    const revoke = within(dialog).getByRole("button", { name: "Revoke key" });
    await user.click(revoke);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.type(within(dialog).getByRole("textbox"), "Reporting notebook");
    await user.click(revoke);
    expect(
      await screen.findByText("Key revoked · Reporting notebook"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Reporting notebook")).toBeNull();
  });

  it("J15 pages the keys and shows the expired one", async () => {
    withIntegrationsVariant("apiKeysLong");
    const user = userEvent.setup();
    renderIntegrations();
    await card("API keys");
    expect(screen.getAllByRole("row")).toHaveLength(51);
    await user.click(screen.getByRole("button", { name: words.keys.more }));
    expect(await screen.findAllByRole("row")).toHaveLength(61);
    cleanup();
    withIntegrationsVariant("apiKeysExpired");
    renderIntegrations();
    expect(await screen.findAllByText("Expired")).not.toHaveLength(0);
  });
});
// J15's tests for the keys (J15 §13): the new key shown once, validation, capabilities, a failing section, O13 and paging.

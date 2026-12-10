import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

describe("J15 Integrations connections", () => {
  it("J15 shows its states", async () => {
    renderIntegrations();
    const ticketing = await card("Ticketing");
    expect(
      within(ticketing).getByText("ServiceNow · Secret saved"),
    ).toBeVisible();
    expect(within(ticketing).getByText("Not tested")).toBeVisible();
    expect(within(ticketing).getByText("Not tested yet")).toBeVisible();
    const chat = await card("Chat channels");
    expect(within(chat).getAllByText("Connected")).toHaveLength(2);
    expect(screen.getByText(/Times in /)).toBeVisible();
    cleanup();
    withIntegrationsVariant("integrationsNeedsAttention");
    renderIntegrations();
    expect(
      await screen.findByText("North region ServiceNow stopped answering."),
    ).toBeVisible();
    expect(screen.getAllByText("Needs attention").length).toBeGreaterThan(0);
  });

  it("J15 shows empty cards with their copy", async () => {
    withIntegrations({ overrides: { admin: "empty" } });
    renderIntegrations();
    const ticketing = await card("Ticketing");
    expect(within(ticketing).getByText(words.cards.emptyTitle)).toBeVisible();
    expect(
      within(ticketing).getByText(words.cards.emptyTicketing),
    ).toBeVisible();
    const chat = await card("Chat channels");
    expect(within(chat).getByText(words.cards.emptyChat)).toBeVisible();
    expect(await card("API keys")).toHaveTextContent(words.keys.emptyTitle);
  });

  it("J15 tests a connection", async () => {
    const user = userEvent.setup();
    renderIntegrations();
    await card("Ticketing");
    await user.click(
      screen.getByRole("button", { name: "Test Transport team Jira" }),
    );
    expect(
      await screen.findByText("Transport team Jira answered."),
    ).toBeInTheDocument();
    const ticketing = await card("Ticketing");
    expect(within(ticketing).queryByText("Not tested")).toBeNull();
  });

  it("J15 says when a test fails", async () => {
    withIntegrationsVariant("integrationTestFailed");
    const user = userEvent.setup();
    renderIntegrations();
    await card("Ticketing");
    await user.click(
      screen.getByRole("button", { name: "Test Transport team Jira" }),
    );
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Transport team Jira didn't answer.");
    expect(
      within(await card("Ticketing")).getAllByText("Needs attention").length,
    ).toBeGreaterThan(0);
  });

  it("J15 connects a tool and hides the secret", async () => {
    const user = userEvent.setup();
    renderIntegrations();
    await card("Ticketing");
    await user.click(
      screen.getByRole("button", { name: words.cards.connectTicketing }),
    );
    await user.click(screen.getByRole("button", { name: "Connect" }));
    expect(await screen.findByText(words.connect.kindMissing)).toBeVisible();
    expect(screen.getByText(words.connect.nameMissing)).toBeVisible();
    await user.click(screen.getByRole("combobox", { name: "Kind" }));
    await user.click(await screen.findByRole("option", { name: "ServiceNow" }));
    await user.type(
      screen.getByRole("textbox", { name: "Name" }),
      "Backup ServiceNow",
    );
    await user.click(screen.getByRole("button", { name: "Connect" }));
    expect(
      await screen.findByText("Enter the instance address."),
    ).toBeVisible();
    await user.type(
      screen.getByRole("textbox", { name: "Instance address" }),
      "https://backup.example.test",
    );
    await user.type(screen.getByRole("textbox", { name: "Client ID" }), "abc");
    await user.type(screen.getByLabelText("Client secret"), "s3cr3t-value");
    await user.click(screen.getByRole("button", { name: "Connect" }));
    expect(
      await screen.findByText("Connected · Backup ServiceNow"),
    ).toBeInTheDocument();
    expect(screen.getByText("Backup ServiceNow")).toBeVisible();
    expect(document.body).not.toHaveTextContent("s3cr3t-value");
    expect(screen.queryByDisplayValue("s3cr3t-value")).toBeNull();
  });
});
// J15's tests for the connections (J15 §13): states, empty cards, Test, a failed test, and Connect that never shows the secret back.

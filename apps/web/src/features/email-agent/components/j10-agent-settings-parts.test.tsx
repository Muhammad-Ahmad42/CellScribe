import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { WS } from "@/lib/reads/mocks/page-test-kit";

import {
  asAdmin,
  renderAgentSettings,
  resetAgentSettings,
  testAgentSettingsWords,
  withAgentVariant,
} from "../mocks/agent-settings-test-kit";
import { allowMockSender } from "../mocks/quarantine-mock-state";
import { quarantineFixtures } from "../mocks/quarantine.fixtures";
import { approversService, fileRulesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testAgentSettingsWords();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetAgentSettings();
});

const table = () => screen.findByRole("table", { name: words.senders.caption });

describe("J10 Email agent settings, Approvers and Senders", () => {
  it("J10 shows list changes as another admin's", async () => {
    asAdmin();
    renderAgentSettings("?tab=approvers");
    await screen.findByText("Recipient list changes");
    const card = screen.getByRole("region", { name: words.approvers.title });
    expect(
      within(card).getByText(
        "Another workspace admin, never the one who proposed it",
      ),
    ).toBeInTheDocument();
    expect(within(card).getAllByRole("group")).toHaveLength(4);
  });

  it("J10 names the care agents who take complaints", async () => {
    asAdmin();
    const spy = vi.spyOn(approversService, "replace");
    const user = userEvent.setup();
    renderAgentSettings("?tab=approvers");
    const remove = await screen.findByRole("button", {
      name: "Remove Nadia Example from care agents who take complaints",
    });
    await user.click(remove);
    await user.click(
      screen.getByRole("button", { name: words.approvers.careAdd }),
    );
    await user.click(screen.getByRole("combobox", { name: "Care agent 2" }));
    await user.click(
      await screen.findByRole("option", { name: /Nadia Example/ }),
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText(words.approvers.saved)).toBeInTheDocument();
    const [, body] = spy.mock.calls[0] ?? [];
    expect(body?.complaint_assignees).toEqual([
      "019a6e8b-63f4-7c8e-8037-be5a4d9f6c82",
      "019a6e8c-52e3-7b7d-9f26-0d4a3c8e5b73",
    ]);
  });

  it("J10 shows each group's default with nobody named", async () => {
    asAdmin();
    withAgentVariant("approversNobodyNamed");
    renderAgentSettings("?tab=approvers");
    await screen.findByText("Recipient list changes");
    const card = screen.getByRole("region", { name: words.approvers.title });
    expect(within(card).queryAllByRole("combobox")).toHaveLength(0);
    expect(
      within(card).getAllByRole("button", { name: words.approvers.add }),
    ).toHaveLength(4);
    expect(
      within(card).getByText("With nobody named, managers approve."),
    ).toBeInTheDocument();
  });

  it("J10 shows a sender added from quarantine", async () => {
    asAdmin();
    renderAgentSettings("?tab=senders");
    await table();
    const held = quarantineFixtures.details[0];
    if (!held) throw new Error("No held email in the fixtures");
    act(() => void allowMockSender(WS, held.id));
    const rows = await table();
    await waitFor(() =>
      expect(within(rows).getByText(held.from.address)).toBeInTheDocument(),
    );
  });

  it("J10 adds and removes allowlist senders", async () => {
    asAdmin();
    const user = userEvent.setup();
    renderAgentSettings("?tab=senders");
    await table();
    const pattern = screen.getByRole("textbox", {
      name: words.senders.pattern,
    });
    await user.type(pattern, "OSS@Operator.example{Enter}");
    expect(
      await screen.findByText("Sender added · oss@operator.example"),
    ).toBeInTheDocument();
    const first = within(await table()).getAllByRole("row")[1];
    expect(first).toHaveTextContent("oss@operator.example");
    await user.type(pattern, "@example.com{Enter}");
    expect(
      await screen.findByText(words.senders.alreadyAllowed),
    ).toBeInTheDocument();
    const remove = within(await table()).getByRole("button", {
      name: "Remove quality.desk@regulator.example from the allowlist",
    });
    await user.click(remove);
    const toast = await screen.findByText(/Sender removed · quality.desk/);
    expect(
      within(await table()).queryByText("quality.desk@regulator.example"),
    ).toBeNull();
    const undo = within(
      toast.closest("[role=status]") ?? document.body,
    ).getByRole("button", { name: "Undo" });
    await user.click(undo);
    expect(
      await screen.findByText(/Sender back on the allowlist/),
    ).toBeInTheDocument();
  });

  it("J10 saves the attachment rules", async () => {
    asAdmin();
    const spy = vi.spyOn(fileRulesService, "replace");
    const user = userEvent.setup();
    renderAgentSettings("?tab=senders");
    await screen.findByRole("switch", { name: "Allowed: Excel workbook" });
    const card = screen.getByRole("region", { name: words.files.title });
    for (const name of ["Excel workbook", "CSV file", "Zip archive"]) {
      await user.click(
        within(card).getByRole("switch", { name: `Allowed: ${name}` }),
      );
    }
    expect(within(card).getByText(words.files.noneAllowed)).toBeInTheDocument();
    await user.click(
      within(card).getByRole("button", { name: "Save changes" }),
    );
    expect(await screen.findByText(words.files.saved)).toBeInTheDocument();
    const [, body, options] = spy.mock.calls[0] ?? [];
    expect(body?.rules.every((rule) => !rule.allowed)).toBe(true);
    expect(options?.ifMatch).toBe('"2"');
  });
});

describe("J10 Email agent settings, page", () => {
  it("J10 guards unsaved changes", async () => {
    asAdmin();
    const user = userEvent.setup();
    const { unsaved } = renderAgentSettings();
    const observe = await screen.findByRole("radio", { name: "Observe" });
    await user.click(observe);
    await user.click(screen.getByRole("tab", { name: words.tabs.approvers }));
    await waitFor(() => expect(unsaved.getState().asking).toBe("leave"));
    act(() => unsaved.getState().answer(false));
    expect(screen.getByRole("tab", { name: words.tabs.agent })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("J10 keeps its tab in the URL", async () => {
    asAdmin();
    renderAgentSettings("?tab=senders");
    expect(
      await screen.findByRole("tab", { name: words.tabs.senders }),
    ).toHaveAttribute("aria-selected", "true");
    cleanup();
    renderAgentSettings("?tab=unknown");
    expect(
      await screen.findByRole("tab", { name: words.tabs.agent }),
    ).toHaveAttribute("aria-selected", "true");
  });

  it("J10 shows view only and Access denied", async () => {
    renderAgentSettings();
    expect(await screen.findByText(words.page.viewOnly)).toBeInTheDocument();
    expect(
      await screen.findByRole("radio", { name: "Advise" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toHaveAttribute("aria-disabled", "true");
    cleanup();
    setMockControls({ rolePreset: "care_agent" });
    renderAgentSettings();
    expect(
      await screen.findByText("You can't open this page"),
    ).toBeInTheDocument();
  });

  it("J10 shows its loading, error and empty states", async () => {
    asAdmin();
    withAgentVariant("approversReadFails");
    renderAgentSettings("?tab=approvers");
    expect(await screen.findByText(words.errors.approvers)).toBeInTheDocument();
    cleanup();
    asAdmin({ scenario: "empty" });
    renderAgentSettings("?tab=senders");
    expect(
      await screen.findByText(words.senders.emptyTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: words.senders.emptyAction }),
    ).toBeVisible();
  });
});
// Unit tests for J10's other parts (J10 §13): approvers, care agents, the allowlist, attachments, the guard, the tab and access.

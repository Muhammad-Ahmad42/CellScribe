import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  openKnowledge,
} from "../mocks/knowledge-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };
const TABLE = { name: "Documents in the knowledge base" };

describe("D12 · Knowledge base", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D12 sits behind the knowledge_base flag", () => {
    expect(navEntry("knowledge.documents").flag).toBe("knowledge_base");
  });

  it("D12 lists the documents", async () => {
    openKnowledge();
    const table = within(await screen.findByRole("table", TABLE, WAIT));
    expect(table.getByText("Transport fault handling procedure")).toBeVisible();
    expect(table.getAllByText("Vendor guide").length).toBeGreaterThan(0);
    expect(table.getAllByText(/Added by Muhammad Aziz on 18 Nov 2026/).length).toBeGreaterThan(0);
    expect(table.getAllByText("Cited in 6 notes").length).toBeGreaterThan(0);
  });

  it("D12 tells zero from missing", async () => {
    openKnowledge();
    const table = within(await screen.findByRole("table", TABLE, WAIT));
    expect(table.getAllByText("Not cited yet").length).toBeGreaterThan(0);
    expect(table.getAllByText(/^Added on 21 Oct 2026/).length).toBeGreaterThan(0);
    expect(table.getByText("Couldn't read it")).toBeVisible();
  });

  it("D12 searches through the address", async () => {
    const onUrlUpdate = vi.fn();
    openKnowledge({ onUrlUpdate });
    await screen.findByRole("table", TABLE, WAIT);
    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText("Search the knowledge base"),
      "tilt{Enter}",
    );
    await vi.waitFor(() => expect(onUrlUpdate).toHaveBeenCalled(), WAIT);
    expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).toContain("q=tilt");
  });

  it("D12 shows ranked results with passages for a search", async () => {
    openKnowledge({ search: "?q=PSCell" });
    const table = within(await screen.findByRole("table", TABLE, WAIT));
    expect(table.getByText(/microwave link margin/)).toBeVisible();
    expect(screen.getByText(/documents? match/)).toBeInTheDocument();
  });

  it("D12 explains the disabled add action", async () => {
    openKnowledge();
    await screen.findByRole("table", TABLE, WAIT);
    const add = screen.getByRole("button", { name: "Add a document" });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleDescription("Needs the Workspace admin role.");
    add.focus();
    expect(add).toHaveFocus();
  });

  it("D12 adds a document", async () => {
    setMockControls({ rolePreset: "workspace_admin" });
    openKnowledge();
    await screen.findByRole("table", TABLE, WAIT);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Add a document" }));
    await user.click(screen.getByRole("button", { name: "Add document" }));
    expect(await screen.findByText("Enter a title.")).toBeVisible();
    expect(screen.getByText("Choose a kind.")).toBeVisible();
    expect(screen.getByText("Choose a file.")).toBeVisible();
  });

  it("D12 shows its states", async () => {
    setMockControls({ scenario: "empty" });
    openKnowledge();
    expect(await screen.findByText("No documents yet", {}, WAIT)).toBeVisible();
  });

  it("D12 shows its error state with Retry", async () => {
    setMockControls({ scenario: "error" });
    openKnowledge();
    expect(
      await screen.findByText("Couldn't load the documents", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
  });

  it("D12 says when nothing matches a search", async () => {
    openKnowledge({ search: "?q=zzzz" });
    expect(
      await screen.findByText("Nothing matches “zzzz”", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear search" })).toBeVisible();
  });

  it("D12 shows the indexing banner for partial data", async () => {
    setMockControls({ scenario: "partial" });
    openKnowledge();
    expect(
      await screen.findByText("Some documents are still being read.", {}, WAIT),
    ).toBeVisible();
  });
});
// Tests of D12: the list, zero and missing, the address search, the disabled add with its reason, the form checks and each state.

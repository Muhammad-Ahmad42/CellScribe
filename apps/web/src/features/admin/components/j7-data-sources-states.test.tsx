import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  mailboxCard,
  renderJ7,
  setJ7Controls,
  withJ7Controls,
} from "../mocks/data-sources-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/data-sources",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const MANAGE = "Managing data sources needs the Workspace admin role.";

describe("J7 · Data sources states", () => {
  withJ7Controls();

  it("J7 shows its stale, partial and error states: stale", async () => {
    setJ7Controls({ scenario: "stale" });
    renderJ7();
    expect(await screen.findByText("Stale data.")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Last file 17 Nov 2026 · 06:12, usual time 06:00; the report will be late\./,
      ),
    ).toBeInTheDocument();
    expect(within(await mailboxCard()).getByText("Late")).toBeInTheDocument();
  });

  it("J7 shows its stale, partial and error states: partial", async () => {
    setJ7Controls({ scenario: "partial" });
    renderJ7();
    expect(
      await screen.findByText("Some sources couldn't be checked."),
    ).toBeInTheDocument();
    expect(screen.getByText("Couldn't check this source")).toBeInTheDocument();
  });

  it("J7 shows its stale, partial and error states: error", async () => {
    setJ7Controls({ scenario: "error" });
    renderJ7();
    expect(
      await screen.findByText("Couldn't load the data sources"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("J7 shows its stale, partial and error states: the site read alone", async () => {
    setJ7Controls({ variants: { admin: "sourcesImportFails" } });
    renderJ7();
    expect(
      await screen.findByText("Couldn't load the site import"),
    ).toBeInTheDocument();
    expect(await mailboxCard()).toBeInTheDocument();
  });

  it("J7 shows its stale, partial and error states: conflict", async () => {
    setJ7Controls({ variants: { admin: "sourcesWriteConflict" } });
    const user = userEvent.setup();
    renderJ7();
    const mailbox = within(await mailboxCard());
    await user.click(mailbox.getByRole("button", { name: "Pause" }));
    expect(
      await screen.findByText("This source changed since you opened it."),
    ).toBeInTheDocument();
  });

  it("J7 explains the actions a role cannot take", async () => {
    setJ7Controls({ rolePreset: "engineer" });
    renderJ7();
    const mailbox = within(await mailboxCard());
    for (const name of ["Test", "Pause", "Change"]) {
      const button = mailbox.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).toHaveAccessibleDescription(MANAGE);
    }
    expect(
      await screen.findByText("Workspace admins upload the site list."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Choose a file")).not.toBeInTheDocument();
  });

  it("J7 explains the actions a role cannot take: no permission", async () => {
    setJ7Controls({ scenario: "no_permission" });
    renderJ7();
    expect(
      await screen.findByText("You can't open this page"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Sources" })).toBeNull();
  });
});
// J7's state tests (J7 §13, AC 10, 11): stale, partial, error, the site read failing alone, a 412, and the actions a role cannot take.

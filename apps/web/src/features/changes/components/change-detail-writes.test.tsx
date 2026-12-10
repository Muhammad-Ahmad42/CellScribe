import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { openChange, WAIT } from "../mocks/verification-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/changes/x",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const verdict = () => screen.findByRole("region", { name: "Verdict" }, WAIT);
const button = (name: string) => screen.findByRole("button", { name }, WAIT);

describe("D10 · Change verification writes", () => {
  it("D10 accepts a verdict", async () => {
    const { user } = openChange();
    await user.click(await button("Accept verdict"));
    expect(
      await screen.findByText(
        "Verdict accepted · X2 link repaired on ring R-12",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    const card = await verdict();
    await waitFor(() =>
      expect(card).toHaveTextContent(/Accepted by you on \d+ \w+ 2026/),
    );
    expect(
      within(card).queryByRole("button", { name: "Accept verdict" }),
    ).toBeNull();
    expect(
      within(card).getByRole("button", { name: "Run again" }),
    ).toBeInTheDocument();
  });

  it("D10 reloads after a conflict", async () => {
    const { user } = openChange({ variant: "verificationAcceptConflict" });
    await user.click(await button("Accept verdict"));
    expect(
      await screen.findByText(
        "This verdict changed since you opened it. It now shows the latest.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("D10 offers Retry when accepting fails", async () => {
    const { user } = openChange({ variant: "verificationAcceptFails" });
    await user.click(await button("Accept verdict"));
    expect(
      await screen.findByText("Couldn't accept the verdict", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Retry" }),
    ).toBeInTheDocument();
  });

  it("D10 explains disabled verdict actions", async () => {
    openChange({ preset: "manager" });
    const accept = await button("Accept verdict");
    expect(accept).toHaveAttribute("aria-disabled", "true");
    expect(accept).toHaveAccessibleDescription(
      "Engineers accept and rerun verdicts",
    );
    const rerun = await button("Run again");
    expect(rerun).toHaveAttribute("aria-disabled", "true");
  });

  it("D10 runs the comparison again", async () => {
    const { user } = openChange();
    await user.click(await button("Run again"));
    expect(
      await screen.findByText(
        "Running the comparison again. The verdict updates here.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    const card = await verdict();
    expect(
      await within(card).findByText("Checking", {}, WAIT),
    ).toBeInTheDocument();
    await waitFor(
      () =>
        expect(
          screen.getByRole("region", { name: "Verdicts for this change" }),
        ).toBeInTheDocument(),
      { timeout: 8000 },
    );
    expect(
      await within(card).findByText("Passed", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText("New verdict: Passed")).toBeInTheDocument();
  });

  it("D10 refuses a second comparison while one runs", async () => {
    const { user } = openChange({ variant: "verificationRerunRunning" });
    await user.click(await button("Run again"));
    expect(
      await screen.findByText(
        "A comparison is already running for this change.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Tests D10's writes (D10 §7): accept with its version, the 412 banner, Retry, disabled actions, a rerun that ends, and the 409 toast.

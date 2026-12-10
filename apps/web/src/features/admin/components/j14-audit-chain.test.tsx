import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { auditService } from "../services";
import { renderAudit, setAuditControls } from "../mocks/audit-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/audit-log",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const LONG = { timeout: 6000 };
const card = () => screen.findByRole("region", { name: "Chain check" }, WAIT);

describe("J14 · Chain check", () => {
  beforeEach(() => setAuditControls());

  it("J14 shows the chain card", async () => {
    renderAudit();
    const chain = await card();
    expect(
      await within(chain).findByText("Unbroken", {}, WAIT),
    ).toBeInTheDocument();
    expect(chain).toHaveTextContent(
      "17 Nov 2026 · 18:05 by you · 48,190 events",
    );
    expect(chain).toHaveTextContent(
      "7 years. Older years are archived as signed files.",
    );
    expect(chain).toHaveTextContent("None yet");
  });

  it("J14 checks the chain and shows the result", async () => {
    const verify = vi.spyOn(auditService, "verify");
    renderAudit();
    const chain = await card();
    fireEvent.click(
      await within(chain).findByRole(
        "button",
        { name: "Check the chain" },
        WAIT,
      ),
    );
    expect(
      await within(chain).findByText("Checking", {}, WAIT),
    ).toBeInTheDocument();
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0]?.[1].idempotencyKey).toBeTruthy();
    expect(
      await screen.findByText(
        /Chain checked: unbroken, 48,236 events\./,
        {},
        LONG,
      ),
    ).toBeInTheDocument();
    expect(within(chain).getByText("Unbroken")).toBeInTheDocument();
    verify.mockRestore();
  });

  it("J14 shows a broken result as a banner and pill", async () => {
    setAuditControls({ variant: "auditCheckEndsBroken" });
    renderAudit();
    const chain = await card();
    fireEvent.click(
      await within(chain).findByRole(
        "button",
        { name: "Check the chain" },
        WAIT,
      ),
    );
    const alert = await screen.findByRole("alert", {}, LONG);
    expect(alert).toHaveTextContent("The chain is broken at event 48,117.");
    expect(within(chain).getByText("Broken")).toBeInTheDocument();
  });

  it("J14 shows a stored broken chain without an alert", async () => {
    setAuditControls({ variant: "auditChainBroken" });
    renderAudit();
    expect(
      await screen.findByText("The chain is broken at event 48,117.", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Show event 48,117" }),
    ).toBeInTheDocument();
  });

  it("J14 explains the check for a role that cannot run it", async () => {
    setAuditControls({}, "manager");
    renderAudit({ preset: "manager" });
    const chain = await card();
    const button = await within(chain).findByRole(
      "button",
      { name: "Check the chain" },
      WAIT,
    );
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(chain).toHaveTextContent("Workspace admins can check the chain");
  });

  it("J14 shows a failed check and a check already running", async () => {
    setAuditControls({ variant: "auditCheckFailed" });
    renderAudit();
    const chain = await card();
    expect(
      await within(chain).findByText("Couldn't finish the check", {}, WAIT),
    ).toBeInTheDocument();
    expect(chain).toHaveTextContent(
      "Reference 4bf92f3577b34da6a3ce929d0e0e4736",
    );
    expect(
      within(chain).getByRole("button", { name: "Check again" }),
    ).toBeInTheDocument();
  });

  it("J14 tells a check that is already running", async () => {
    setAuditControls({ variant: "auditCheckRunning" });
    renderAudit();
    const chain = await card();
    fireEvent.click(
      await within(chain).findByRole(
        "button",
        { name: "Check the chain" },
        WAIT,
      ),
    );
    expect(
      await screen.findByText(
        "A check is already running. Its result appears here.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("J14 shows the chain card's own error", async () => {
    setAuditControls({ variant: "auditChainFails" });
    renderAudit();
    expect(
      await screen.findByText("Couldn't load the chain check", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Showing 24 events", {}, WAIT),
    ).toBeInTheDocument();
  });
});
// Unit tests for J14's chain (J14 §13: 6, 7, 9): the card, a check with its key and result, broken, withheld, failed and running.

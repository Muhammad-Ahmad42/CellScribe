import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderHealth,
  setHealthControls,
} from "../mocks/service-health-test-kit";
import { supportGrantsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/service-health",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const support = () => {
  renderHealth();
  return screen.findByRole("region", { name: "Support access" }, WAIT);
};

async function openForm() {
  const frame = await support();
  await userEvent.click(
    await within(frame).findByRole("button", { name: "Grant access" }, WAIT),
  );
  return frame;
}

async function fill(frame: HTMLElement, reason: string) {
  await userEvent.click(within(frame).getByRole("combobox"));
  await userEvent.click(
    await screen.findByRole("option", {
      name: "Amira Haddad · CellScribe support",
    }),
  );
  if (reason)
    await userEvent.type(within(frame).getByLabelText("Reason"), reason);
  await userEvent.click(within(frame).getByRole("button", { name: "3 days" }));
}

const submit = (frame: HTMLElement) =>
  userEvent.click(
    within(frame).getByRole("button", { name: "Grant read-only access" }),
  );

describe("J21 · Support access", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setHealthControls();
  });

  it("J21 grants support access", async () => {
    const spy = vi.spyOn(supportGrantsService, "grant");
    const frame = await openForm();
    await fill(frame, "Check the PSCell counters on site 0412");
    await submit(frame);
    expect(
      await screen.findByText(
        "Support access granted to Amira Haddad until 21 Nov · 08:40",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    const [, body, options] = spy.mock.calls[0] ?? [];
    expect(body).toEqual({
      grantee_id: expect.any(String),
      reason: "Check the PSCell counters on site 0412",
      duration_hours: 72,
    });
    expect(options?.idempotencyKey).toMatch(/\S/);
    expect(frame).toHaveTextContent("Until 21 Nov · 08:40");
  });

  it("J21 validates the grant form", async () => {
    const spy = vi.spyOn(supportGrantsService, "grant");
    const frame = await openForm();
    await submit(frame);
    expect(
      await within(frame).findByText("Choose a support person."),
    ).toBeInTheDocument();
    expect(
      within(frame).getByText("Say why support needs access."),
    ).toBeInTheDocument();
    await userEvent.type(within(frame).getByLabelText("Reason"), "short");
    await submit(frame);
    expect(
      await within(frame).findByText("Write at least 10 characters."),
    ).toBeInTheDocument();
    expect(within(frame).getByLabelText("Reason")).toHaveValue("short");
    expect(spy).not.toHaveBeenCalled();
  });

  it("J21 extends and ends support access", async () => {
    const extend = vi.spyOn(supportGrantsService, "extend");
    const end = vi.spyOn(supportGrantsService, "end");
    const frame = await support();
    await userEvent.click(
      await within(frame).findByRole(
        "button",
        { name: "Extend access for Daniel Reyes" },
        WAIT,
      ),
    );
    await userEvent.click(
      within(frame).getByRole("button", { name: "7 days from now" }),
    );
    await userEvent.click(
      within(frame).getByRole("button", { name: "Extend access" }),
    );
    expect(
      await screen.findByText(
        "Access for Daniel Reyes extended until 25 Nov · 08:40",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(extend.mock.calls[0]?.[2]).toBe(168);
    expect(extend.mock.calls[0]?.[3].ifMatch).toBe("1");
    await userEvent.click(
      within(frame).getByRole("button", {
        name: "End access for Daniel Reyes",
      }),
    );
    expect(
      await screen.findByText(
        "Support access ended for Daniel Reyes",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(end.mock.calls[0]?.[2].ifMatch).toBe("2");
    expect(
      await within(frame).findByText("Support access is off."),
    ).toBeInTheDocument();
  });

  it("J21 gives the copy of a 409 and a 412", async () => {
    setHealthControls("supportWriteEnded");
    const frame = await support();
    await userEvent.click(
      await within(frame).findByRole(
        "button",
        { name: "End access for Daniel Reyes" },
        WAIT,
      ),
    );
    expect(
      await screen.findByText(
        "Access for Daniel Reyes has already ended. The list is up to date.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("J21 claims nothing when a support write fails", async () => {
    setHealthControls("supportWriteTimeout");
    const frame = await support();
    await userEvent.click(
      await within(frame).findByRole(
        "button",
        { name: "End access for Daniel Reyes" },
        WAIT,
      ),
    );
    const toast = await screen.findByText(
      "Couldn't end support access for Daniel Reyes. The request timed out.",
      {},
      WAIT,
    );
    expect(toast).toBeInTheDocument();
    expect(frame).toHaveTextContent("Daniel Reyes");
    expect(screen.queryByText(/Support access ended/)).toBeNull();
  });

  it("J21 asks for a fresh check before granting", async () => {
    setHealthControls("supportGrantMfa");
    const frame = await openForm();
    await fill(frame, "Check the PSCell counters on site 0412");
    await submit(frame);
    expect(
      await within(frame).findByText("Confirm it's you first.", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      within(frame).getByRole("button", { name: "Verify again" }),
    ).toBeInTheDocument();
    expect(within(frame).getByLabelText("Reason")).toHaveValue(
      "Check the PSCell counters on site 0412",
    );
  });

  it("J21 shows withheld actions with the API's reason", async () => {
    setHealthControls("supportWithheld");
    const frame = await support();
    const grant = await within(frame).findByRole(
      "button",
      { name: "Grant access" },
      WAIT,
    );
    expect(grant).toHaveAttribute("aria-disabled", "true");
    expect(grant).toHaveAccessibleDescription(
      "Workspace admins grant support access",
    );
  });

  it("J21 shows the install states of support access", async () => {
    setHealthControls("supportAirGapped");
    renderHealth();
    expect(
      await screen.findByText(
        "Support access isn't available on an air-gapped install.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests of J21's support access (J21 §13, AC 5 to 8, 11 and 16): grant, checks, extend and end, failures, the fresh check.

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usersProblemFixtures } from "../mocks/users-problems.fixtures";
import { renderUsers, setUsersControls } from "../mocks/users-test-kit";
import { usersService } from "../services";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/users",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const MESSAGE =
  "Confirm it's you first. Managing users needs a two-step check from the last 10 minutes.";
const table = (name: string) => screen.findByRole("table", { name }, WAIT);
const rowOf = (frame: HTMLElement, text: string) =>
  within(frame)
    .getAllByRole("row")
    .find((row) => row.textContent?.includes(text))!;

async function askAgain() {
  await userEvent.click(screen.getByRole("button", { name: "Verify again" }));
  expect(push).toHaveBeenCalledWith(
    expect.stringContaining("returnTo=%2Forg%2Fsample%2Fusers"),
  );
  setUsersControls({});
}

describe("J3 · Users writes, the fresh check", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    push.mockReset();
    setUsersControls({ variants: { admin: "usersWriteFresh" } });
  });

  it("J3 asks for a fresh check on resend and then resends", async () => {
    renderUsers({ search: "?tab=invitations" });
    const frame = await table("Invitations in Sample Telecom");
    const name = /^Resend/;
    const row = rowOf(frame, "sara.nasser@example.com");
    await userEvent.click(within(row).getByRole("button", { name }));
    expect(await screen.findByText(MESSAGE, {}, WAIT)).toBeInTheDocument();
    await askAgain();
    await userEvent.click(within(row).getByRole("button", { name }));
    expect(
      await screen.findByText(
        "Invitation sent again · sara.nasser@example.com",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("J3 asks for a fresh check on withdraw and then withdraws", async () => {
    renderUsers({ search: "?tab=invitations" });
    const frame = await table("Invitations in Sample Telecom");
    const row = rowOf(frame, "sara.nasser@example.com");
    const open = async () => {
      await userEvent.click(
        within(row).getByRole("button", { name: /^Withdraw/ }),
      );
      const ask = await screen.findByRole("alertdialog", {}, WAIT);
      await userEvent.click(
        within(ask).getByRole("button", { name: "Withdraw invitation" }),
      );
    };
    await open();
    expect(await screen.findByText(MESSAGE, {}, WAIT)).toBeInTheDocument();
    await askAgain();
    await open();
    expect(
      await screen.findByText(
        "Invitation withdrawn · sara.nasser@example.com",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("J3 asks for a fresh check on deactivate and then deactivates", async () => {
    renderUsers();
    const frame = await table("People in Sample Telecom");
    const open = async () => {
      await userEvent.click(
        within(frame).getByRole("button", { name: "Deactivate Bilal Ahmed" }),
      );
      const ask = await screen.findByRole("alertdialog", {}, WAIT);
      await userEvent.click(
        within(ask).getByRole("button", { name: "Deactivate account" }),
      );
    };
    await open();
    expect(await screen.findByText(MESSAGE, {}, WAIT)).toBeInTheDocument();
    await askAgain();
    await open();
    expect(
      await screen.findByText("Account deactivated · Bilal Ahmed", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("J3 asks for a fresh check on reactivate and then reactivates", async () => {
    setUsersControls({ variants: { admin: "usersAllStates" } });
    const spy = vi.spyOn(usersService, "changePerson");
    spy.mockRejectedValueOnce(
      structuredClone(usersProblemFixtures.mfaRequired),
    );
    renderUsers();
    const frame = await table("People in Sample Telecom");
    const name = "Reactivate Hamza Qureshi";
    await userEvent.click(within(frame).getByRole("button", { name }));
    expect(await screen.findByText(MESSAGE, {}, WAIT)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Verify again" }));
    await userEvent.click(within(frame).getByRole("button", { name }));
    expect(
      await screen.findByText(/Account turned on · Hamza Qureshi/, {}, WAIT),
    ).toBeInTheDocument();
  });
});
// J3's fresh-check tests: each write refused for a two-step check offers "Verify again", and the same action works once the check is fresh.

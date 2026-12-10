import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdControls,
  renderWorkspaces,
  rowOf,
  WAIT,
} from "../mocks/organisation-workspaces-test-kit";
import {
  renderAccess,
  setAccessControls,
} from "../mocks/workspace-access-test-kit";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/workspaces",
  useParams: () => ({}),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const LINE =
  "Changing someone's access needs a two-step check from the last 10 minutes.";
const RETURN = expect.stringContaining("returnTo=%2Forg%2Fsample%2Fworkspaces");

async function choose(label: string, option: string) {
  const user = userEvent.setup();
  const form = screen.getByRole("form", { name: "Add a person" });
  await user.click(within(form).getByRole("combobox", { name: label }));
  await user.click(await screen.findByRole("option", { name: option }));
}

describe("I1 and I2 · The fresh two-step check", () => {
  afterEach(() => {
    push.mockReset();
    setMockControls(DEFAULT_CONTROLS);
  });

  it("I1 asks for a fresh check before adding me as admin", async () => {
    holdControls({ variants: { workspaces: "assignAdminMfaRequired" } });
    renderWorkspaces();
    const user = userEvent.setup();
    const south = await rowOf("South region");
    await user.click(
      within(south).getByRole("button", {
        name: "Add me as its admin: South region",
      }),
    );
    expect(await screen.findByText(LINE, {}, WAIT)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Verify again" }));
    expect(push).toHaveBeenCalledWith(RETURN);
  });

  it("I2 asks for a fresh check before adding and keeps the choices", async () => {
    setAccessControls({ variants: { workspaces: "accessMfaRequired" } });
    renderAccess();
    const user = userEvent.setup();
    await screen.findByRole("table", {}, WAIT);
    await user.click(screen.getByRole("button", { name: "Add a person" }));
    await choose("Workspace", "South region");
    await choose("Person", "Layla Haddad");
    await choose("Role", "Viewer");
    await user.click(screen.getByRole("button", { name: "Add to workspace" }));
    const form = screen.getByRole("form", { name: "Add a person" });
    expect(await within(form).findByText(LINE, {}, WAIT)).toBeVisible();
    expect(
      within(form).getByRole("combobox", { name: "Role" }),
    ).toHaveTextContent("Viewer");
    await user.click(
      within(form).getByRole("button", { name: "Verify again" }),
    );
    expect(push).toHaveBeenCalledWith(RETURN);
  });
});
// Unit tests of I1 and I2 (S1): an mfa-required answer shows "Confirm it's you first.", keeps the choices, and goes to sign-in and back.

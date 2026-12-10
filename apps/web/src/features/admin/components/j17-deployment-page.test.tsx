import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import {
  renderDeployment,
  setDeploymentControls,
} from "../mocks/deployment-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/deployment",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const card = (name: string) => screen.findByRole("region", { name }, WAIT);

describe("J17 · Deployment and model", () => {
  beforeEach(() => setDeploymentControls());

  it("J17 shows the install", async () => {
    renderDeployment();
    const install = within(await card("This install"));
    expect(install.getByText("CellScribe version")).toBeVisible();
    expect(install.getByText("1.4.2")).toBeVisible();
    expect(install.getByText("Connected")).toBeVisible();
    expect(install.getByText("Gemma 4")).toBeVisible();
    expect(install.getByText("Ollama")).toBeVisible();
    const support = screen.getByRole("complementary", {
      name: "Errors and support",
    });
    expect(within(support).getByText("Kept on this install")).toBeVisible();
    expect(
      within(support).getByText("Off unless an admin grants access"),
    ).toBeVisible();
  });

  it("J17 lists updates and the up-to-date line", async () => {
    renderDeployment();
    const versions = within(await card("Versions"));
    const table = versions.getByRole("table", {
      name: "Versions of CellScribe",
    });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("1.4.2");
    expect(rows[1]).toHaveTextContent("Installed");
    expect(rows[2]).toHaveTextContent("1.5.0");
    expect(rows[2]).toHaveTextContent("10 Nov 2026");
    expect(rows[2]).toHaveTextContent("Available");
    expect(versions.queryByText("CellScribe is up to date.")).toBeNull();
  });

  it("J17 lists updates and the up-to-date line when none is waiting", async () => {
    setDeploymentControls({ variants: { admin: "deploymentUpToDate" } });
    renderDeployment();
    const versions = within(await card("Versions"));
    expect(versions.getByText("CellScribe is up to date.")).toBeVisible();
    expect(versions.getAllByRole("row")).toHaveLength(2);
  });

  it("J17 explains the air-gapped mode", async () => {
    setDeploymentControls({ variants: { admin: "deploymentAirGapped" } });
    renderDeployment();
    const install = within(await card("This install"));
    expect(install.getByText("Air-gapped")).toBeVisible();
    const versions = within(await card("Versions"));
    expect(
      versions.getByText(
        "Updates arrive by file transfer. This install never calls out.",
      ),
    ).toBeVisible();
    expect(
      versions.getByText("Update check: not used in air-gapped mode"),
    ).toBeVisible();
    expect(versions.queryByText("CellScribe is up to date.")).toBeNull();
    expect(versions.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText("Diagnostic bundle only")).toBeVisible();
  });

  it("J17 shows the stale banner", async () => {
    setDeploymentControls({ scenario: "stale" });
    renderDeployment();
    const banner = await screen.findByRole("status", {}, WAIT);
    expect(banner).toHaveTextContent(
      "Stale data. Updates last checked 15 Nov at 06:00 (Asia/Riyadh). Check the install's connection.",
    );
  });

  it("J17 explains the disabled service health link", async () => {
    renderDeployment(meFixtures.orgAdminNoMembership);
    await card("Errors and support").catch(() => undefined);
    const link = await screen.findByRole(
      "button",
      { name: "Open service health" },
      WAIT,
    );
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAccessibleDescription(
      "Open it from a workspace you belong to.",
    );
  });

  it("J17 links to service health for a person who may open it", async () => {
    renderDeployment();
    const link = await screen.findByRole(
      "link",
      { name: "Open service health" },
      WAIT,
    );
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining("/service-health"),
    );
  });

  it("J17 shows its states: loading", () => {
    setDeploymentControls({ scenario: "slow" });
    renderDeployment();
    expect(
      screen.getByRole("heading", { name: "Deployment and model" }),
    ).toBeVisible();
    expect(screen.getByText("Loading the deployment")).toBeInTheDocument();
    expect(document.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("J17 shows its states: error with Retry", async () => {
    setDeploymentControls({ scenario: "error" });
    renderDeployment();
    expect(
      await screen.findByText("Couldn't load the deployment", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("The server ran into a problem. Nothing was lost."),
    ).toBeVisible();
    setMockControls({ scenario: "default" });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await card("This install")).toBeVisible();
  });

  it("J17 shows its states: rate limited", async () => {
    setDeploymentControls({
      scenario: "error",
      variants: { admin: "rateLimited" },
    });
    renderDeployment();
    expect(
      await screen.findByText("Couldn't load the deployment", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(/Too many requests\. Try again in 30 seconds\./),
    ).toBeVisible();
  });

  it("J17 shows access denied on 403", async () => {
    setDeploymentControls({ scenario: "no_permission" });
    renderDeployment();
    expect(
      await screen.findByRole(
        "heading",
        { name: "You can't open this page" },
        WAIT,
      ),
    ).toBeVisible();
  });
});
// Unit tests of J17 (J17 §13, AC 3 to 8): the install, the versions, the air-gapped mode, the stale banner, the link and the states.

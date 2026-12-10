import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderRoles,
  setRolesControls,
  testRolesAccess,
  testRolesWords,
} from "../mocks/roles-test-kit";
import { rolesFixtures } from "../mocks/roles.fixtures";
import { RolesPage } from "./roles-page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/org/sample/roles",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const page = <RolesPage words={testRolesWords} access={testRolesAccess} />;
const table = () =>
  screen.findByRole("table", { name: "What each role can do" }, WAIT);
const summary = () =>
  screen.findByRole("region", { name: "The eight roles" }, WAIT);
const rowOf = async (label: string) =>
  within(await table()).getByRole("row", { name: new RegExp(`^${label}`) });

describe("J4 · Roles and permissions", () => {
  beforeEach(() => setRolesControls());

  it("J4 shows what each role can and cannot do", async () => {
    renderRoles(page);
    await table();
    const card = within(await summary());
    const terms = card.getAllByRole("term").map((term) => term.textContent);
    expect(terms).toEqual(rolesFixtures.mvp.roles.map((role) => role.label));
    expect(
      card.getByText("Can: Read everything in the workspace"),
    ).toBeVisible();
    expect(card.getByText("Can't: Change anything")).toBeVisible();
  });

  it("J4 renders the API's permission table", async () => {
    renderRoles(page);
    const frame = within(await table());
    const heads = frame
      .getAllByRole("columnheader")
      .map((th) => th.textContent);
    expect(heads).toEqual([
      "Permission",
      ...rolesFixtures.mvp.roles.map((role) => role.label),
    ]);
    const groups = frame
      .getAllByRole("rowheader")
      .filter((th) => th.getAttribute("scope") === "rowgroup");
    expect(groups.map((th) => th.textContent)).toEqual(
      rolesFixtures.mvp.groups.map((group) => group.label),
    );
    const count = rolesFixtures.mvp.groups.flatMap(
      (group) => group.rows,
    ).length;
    expect(frame.getAllByRole("row")).toHaveLength(1 + groups.length + count);
  });

  it("J4 shows roles as the API names them", async () => {
    setRolesControls({ variants: { admin: "rolesRenamed" } });
    renderRoles(page);
    const frame = within(await table());
    expect(
      frame.getByRole("columnheader", { name: "Network manager" }),
    ).toBeVisible();
    expect(frame.getByRole("columnheader", { name: "Auditor" })).toBeVisible();
    expect(frame.queryByRole("columnheader", { name: "Manager" })).toBeNull();
    expect(within(await summary()).getByText("Auditor")).toBeVisible();
  });

  it("J4 shows the step 1C grants from the fixture", async () => {
    renderRoles(page);
    const label = within(await rowOf("Give cause feedback"));
    expect(label.getAllByText("Allowed")).toHaveLength(3);
    const complaint = within(await rowOf("Decide a complaint reply"));
    expect(
      complaint.getByText("Care agent: when named in Email agent settings"),
    ).toBeVisible();
    expect(
      complaint.getByText("Limited, when named in Email agent settings"),
    ).toBeInTheDocument();
  });

  it("J4 shows V1 rows only when their release is on", async () => {
    renderRoles(page);
    await table();
    expect(
      screen.queryByRole("row", { name: /^Decide an external reply/ }),
    ).toBeNull();
    expect(screen.queryByText("Integration keys")).toBeNull();
  });

  it("J4 shows V1 rows and the integration-key line with V1", async () => {
    setRolesControls({ release: "v1" });
    renderRoles(page);
    expect(await rowOf("Decide an external reply")).toBeVisible();
    const card = within(await summary());
    expect(card.getByText("Integration keys")).toBeVisible();
    expect(
      card.getByText("Can: Use only the scopes it was granted"),
    ).toBeVisible();
    expect(card.getByText("Can't: Sign in to the interface")).toBeVisible();
  });

  it("J4 names every access cell", async () => {
    renderRoles(page);
    const row = within(await rowOf("See the approvals queue"));
    const names = row
      .getAllByRole("cell")
      .map((cell) => cell.querySelector(".sr-only")?.textContent);
    expect(names).toEqual([
      "Not allowed",
      "Allowed",
      "Allowed",
      "Allowed",
      "Allowed",
      "Not allowed",
      "Limited, assigned complaints only",
      "Allowed",
    ]);
  });
});
// Unit tests of J4 (J4 §13): the summary, the table as the API sends it, renamed roles, the step 1C grants, V1 rows and cell names.

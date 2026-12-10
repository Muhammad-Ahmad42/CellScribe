import { screen } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  browserIn,
  create,
  field,
  polyfillSelect,
  workspaceScreen as screenOf,
} from "../mocks/create-workspace-kit";
import {
  memberOnly,
  renderSetup,
  setSetupControls,
  withVariant,
} from "../mocks/setup-test-kit";

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92" }),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock(import("../lib/full-load"), () => ({ openWorkspace: vi.fn() }));

beforeAll(polyfillSelect);
beforeEach(() => {
  setSetupControls(withVariant("organisationDetailsSaved"));
  browserIn("Nowhere/None");
});
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("B3 create workspace fields (B3 §8)", () => {
  it("B3 shows the five fields with their help text", async () => {
    renderSetup(screenOf());
    expect(await field("Workspace name")).toHaveAttribute(
      "placeholder",
      "For example, North region",
    );
    expect(
      screen.getByText("Shown in the top bar and on every report."),
    ).toBeVisible();
    expect(screen.getByLabelText("Operator name")).toHaveValue(
      "Sample Telecom",
    );
    expect(
      screen.getByText("The part of the network this workspace covers."),
    ).toBeVisible();
    expect(screen.getByLabelText("Region")).toHaveAttribute(
      "placeholder",
      "For example, North",
    );
    expect(
      screen.getByText(/^Local days and report times follow this zone/),
    ).toBeVisible();
    expect(screen.getByLabelText("Mailbox address")).toHaveAttribute(
      "placeholder",
      "For example, kpi-reports",
    );
    expect(screen.getByText("Step 2 of 3")).toBeVisible();
  });

  it("B3 explains workspaces for an MSP", async () => {
    setSetupControls(withVariant("organisationMsp"));
    renderSetup(screenOf());
    expect(
      await screen.findByText(
        /^Each operator you serve gets its own workspace/,
      ),
    ).toBeVisible();
    expect(screen.getByLabelText("Operator name")).toHaveValue("");
  });

  it("B3 lists time zones with their offset and picks the browser's zone", async () => {
    browserIn("Asia/Riyadh");
    const { user } = renderSetup(screenOf());
    await field("Workspace name");
    const trigger = screen.getByRole("combobox", { name: "Time zone" });
    expect(trigger).toHaveTextContent("Asia/Riyadh · UTC+03:00");
    await user.click(trigger);
    expect(
      await screen.findByRole("option", { name: "Europe/London · UTC+00:00" }),
    ).toBeInTheDocument();
  });

  it("B3 previews the whole mailbox address", async () => {
    const { user } = renderSetup(screenOf());
    await field("Mailbox address");
    expect(
      screen.getByText(
        "CellScribe reads the reports sent here: …\u2060@mail.cellscribe.example",
      ),
    ).toBeVisible();
    await user.type(screen.getByLabelText("Mailbox address"), "KPI-Reports");
    expect(
      screen.getByText(
        "CellScribe reads the reports sent to kpi-reports@mail.cellscribe.example.",
      ),
    ).toBeVisible();
  });

  it("B3 shows each field message under its field", async () => {
    const { user } = renderSetup(screenOf());
    await user.clear(await field("Operator name"));
    await user.click(create());
    for (const text of [
      "Enter a name for the workspace",
      "Enter the operator's name",
      "Enter the region this workspace covers",
      "Enter the part of the address before the @",
    ]) {
      expect(await screen.findByText(text)).toBeVisible();
    }
    expect(screen.getAllByText("Choose a time zone")).toHaveLength(2);
    expect(document.activeElement).toBe(
      screen.getByLabelText("Workspace name"),
    );
    await user.type(screen.getByLabelText("Workspace name"), "A");
    await user.type(screen.getByLabelText("Mailbox address"), "-a-");
    await user.click(create());
    expect(await screen.findByText("Use 2 to 80 characters")).toBeVisible();
    expect(
      screen.getByText(
        /^Use 3 to 40 lowercase letters, digits, dots or hyphens/,
      ),
    ).toBeVisible();
  });

  it("B3 shows Access denied without workspaces.manage", async () => {
    renderSetup(screenOf(), memberOnly);
    expect(
      await screen.findByRole("heading", { name: "You can't open this page" }),
    ).toBeVisible();
  });
});
// B3's acceptance criteria 1 to 5 and 10 (B3 §13): the fields, the MSP line, the zones, the address preview and the messages.

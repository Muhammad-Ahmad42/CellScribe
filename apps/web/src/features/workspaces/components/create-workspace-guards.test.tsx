import { cleanup, screen, waitFor } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { mockCreatedWorkspaces } from "@/lib/session/mocks/mock-created";
import { deferred } from "@/lib/session/mocks/session-test-kit";

import {
  browserIn,
  create,
  field,
  fillAll,
  polyfillSelect,
  workspaceScreen as screenOf,
} from "../mocks/create-workspace-kit";
import {
  renderSetup,
  setSetupControls,
  withVariant,
} from "../mocks/setup-test-kit";
import { workspaceService } from "../services";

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
afterEach(() => {
  vi.restoreAllMocks();
  setMockControls(DEFAULT_CONTROLS);
});

const refuse = (error: ReturnType<typeof appError>) =>
  vi.spyOn(workspaceService, "createWorkspace").mockRejectedValue(error);

describe("B3 create workspace, guarded (code review 3.2)", () => {
  it("B3 stays busy until the new workspace opens, so a second press creates nothing", async () => {
    const waiting = deferred<never>();
    const { user, fake } = renderSetup(screenOf());
    await fillAll(user);
    fake.service.getMe.mockReturnValue(waiting.promise);
    await user.click(create());
    await waitFor(() => expect(mockCreatedWorkspaces()).toHaveLength(1));
    await user.click(create());
    expect(create()).toHaveAttribute("aria-busy", "true");
    expect(mockCreatedWorkspaces()).toHaveLength(1);
  });

  it("B3 says the creation failed when a refusal names no field it has", async () => {
    refuse(appError("validation", { status: 422, fields: { "": ["No"] } }));
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't create the workspace.",
    );
  });

  it("B3 reads another conflict as a failure, not as a taken address", async () => {
    refuse(appError("conflict", { status: 409, type: "/problems/other" }));
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(
      screen.queryByText("That address is taken. Try another."),
    ).toBeNull();
  });

  it("B3 puts focus on the time zone the server refused", async () => {
    const fields = { time_zone: ["Choose a time zone"] };
    refuse(appError("validation", { status: 422, fields }));
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Time zone" })).toHaveFocus(),
    );
  });

  it("B3 brings back a half-filled draft", async () => {
    const first = renderSetup(screenOf());
    await first.user.type(await field("Workspace name"), "North");
    cleanup();
    renderSetup(screenOf());
    expect(await field("Workspace name")).toHaveValue("North");
  });
});
// B3 against the code review's findings: one creation, a refusal that names nothing, another conflict, focus and a partial draft.

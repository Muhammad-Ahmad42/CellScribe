import { screen, waitFor } from "@testing-library/react";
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
import { mockCreatedWorkspaces } from "@/lib/session/mocks/mock-created";
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { openWorkspace } from "../lib/full-load";
import {
  browserIn,
  create,
  field,
  fillAll,
  polyfillSelect,
  workspaceScreen as screenOf,
} from "../mocks/create-workspace-kit";
import {
  ORGANISATION_ID,
  renderSetup,
  setSetupControls,
  withVariant,
} from "../mocks/setup-test-kit";
import { workspaceService } from "../services";

const route = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92" }),
  usePathname: () => "/",
  useRouter: () => ({ push: route.push, replace: vi.fn() }),
}));

vi.mock(import("../lib/full-load"), () => ({ openWorkspace: vi.fn() }));

const saved = "organisationDetailsSaved";

beforeAll(polyfillSelect);
beforeEach(() => {
  setSetupControls(withVariant(saved));
  route.push.mockClear();
  vi.mocked(openWorkspace).mockClear();
  browserIn("Nowhere/None");
});
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("B3 create workspace writes (B3 §7)", () => {
  it("B3 keeps the typed values after the address is taken", async () => {
    setSetupControls(withVariant("mailboxTaken"));
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    expect(
      await screen.findByText("That address is taken. Try another."),
    ).toBeVisible();
    expect(screen.getByLabelText("Mailbox address")).toHaveValue("kpi-reports");
    expect(screen.getByLabelText("Workspace name")).toHaveValue("North region");
    expect(openWorkspace).not.toHaveBeenCalled();
  });

  it("B3 keeps the typed values after a server error", async () => {
    setSetupControls(withVariant("createError"));
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't create the workspace. Your input is kept. Try again.",
    );
    expect(screen.getByLabelText("Workspace name")).toHaveValue("North region");
  });

  it("B3 retries with the same idempotency key", async () => {
    setSetupControls(withVariant("createTimeout"));
    const send = vi.spyOn(workspaceService, "createWorkspace");
    const { user } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request timed out. Try again; the workspace won't be created twice.",
    );
    await user.click(create());
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    const keys = send.mock.calls.map(([, , options]) => options.idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
    setMockControls({ variants: { workspaces: saved } });
    await user.click(create());
    await waitFor(() => expect(openWorkspace).toHaveBeenCalled());
    expect(mockCreatedWorkspaces()).toHaveLength(1);
  });

  it("B3 opens the new workspace's checklist after creating it", async () => {
    const { user, fake } = renderSetup(screenOf());
    await fillAll(user);
    await user.click(create());
    await waitFor(() => expect(openWorkspace).toHaveBeenCalled());
    const [id, href] = vi.mocked(openWorkspace).mock.calls[0] ?? [];
    expect(href).toBe(`/w/${id}/setup?created=1`);
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
  });

  it("B3 returns to Workspaces when opened from there", async () => {
    const { user } = renderSetup(screenOf(true));
    await field("Workspace name");
    expect(screen.queryByText("Step 2 of 3")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(
        `/org/${ORGANISATION_ID}/workspaces`,
      ),
    );
  });

  it("B3 guards unsaved changes on Back", async () => {
    const store = createUnsavedStore();
    const { user } = renderSetup(
      <UnsavedContext value={store}>{screenOf()}</UnsavedContext>,
    );
    await user.type(await field("Workspace name"), "North");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(store.getState().asking).toBe("leave");
    store.getState().answer(true);
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(
        `/org/${ORGANISATION_ID}/setup/organisation`,
      ),
    );
  });
});
// B3's acceptance criteria 6 to 9 (B3 §13): the taken address, a server error, the idempotency key, the landing, Cancel and Back.

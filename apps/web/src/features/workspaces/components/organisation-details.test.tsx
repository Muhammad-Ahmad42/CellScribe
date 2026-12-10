import { cleanup, screen, waitFor } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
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
import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import {
  ORGANISATION_ID,
  renderSetup,
  setSetupControls,
  setupWords as words,
  withVariant,
} from "../mocks/setup-test-kit";
import { organisationService } from "../services";
import { OrganisationDetailsScreen } from "./organisation-details-screen";

const route = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92" }),
  usePathname: () => "/",
  useRouter: () => ({ push: route.push, replace: vi.fn(), back: route.back }),
}));

const screenOf = (fromSettings = false) => (
  <OrganisationDetailsScreen
    organisationId={ORGANISATION_ID}
    page="Organisation details"
    words={words.organisation}
    common={words.common}
    access={words.access}
    fromSettings={fromSettings}
  />
);

const nameInput = () => screen.findByLabelText("Organisation name");
const submit = () => screen.getByRole("button", { name: "Save and continue" });
const kindRadio = (name: RegExp) => screen.getByRole("radio", { name });

async function chooseCountry(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox", { name: "Country" }));
  await user.click(await screen.findByRole("option", { name: "Saudi Arabia" }));
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await nameInput();
  await user.click(kindRadio(/^Operator/));
  await chooseCountry(user);
}

beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.releasePointerCapture = () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  setSetupControls();
  route.push.mockClear();
  route.back.mockClear();
});
afterEach(() => setMockControls(DEFAULT_CONTROLS));

describe("B2 organisation details (B2 §8)", () => {
  it("B2 fills the provisioned name and leaves type and country empty", async () => {
    renderSetup(screenOf());
    expect(await nameInput()).toHaveValue("Sample Telecom");
    expect(kindRadio(/^Operator/)).not.toBeChecked();
    expect(kindRadio(/^Managed service provider/)).not.toBeChecked();
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveTextContent(
      "Choose a country",
    );
    expect(screen.getByText("Step 1 of 3")).toBeVisible();
  });

  it("B2 shows each required message under its field", async () => {
    const { user } = renderSetup(screenOf());
    await nameInput();
    await user.click(submit());
    expect(
      await screen.findByText("Choose the type of organisation"),
    ).toBeVisible();
    expect(screen.getAllByText("Choose a country")).toHaveLength(2);
    expect(document.activeElement).toBe(kindRadio(/^Operator/));
  });

  it("B2 checks the length of the organisation name", async () => {
    const { user } = renderSetup(screenOf());
    const input = await nameInput();
    await user.clear(input);
    await user.click(submit());
    expect(
      await screen.findByText("Enter the organisation's name"),
    ).toBeVisible();
    await user.type(input, "A");
    await user.click(submit());
    expect(await screen.findByText("Use at least 2 characters")).toBeVisible();
    await user.clear(input);
    await user.click(input);
    await user.paste("x".repeat(121));
    await user.click(submit());
    expect(
      await screen.findByText("Use 120 characters or fewer"),
    ).toBeVisible();
  });

  it("B2 maps server errors to their fields", async () => {
    setSetupControls(withVariant("organisationInvalid"));
    const { user } = renderSetup(screenOf());
    await fillValid(user);
    await user.click(submit());
    expect(await screen.findByText("Use at least 2 characters")).toBeVisible();
    expect(await nameInput()).toHaveAttribute("aria-invalid", "true");
    expect(kindRadio(/^Operator/)).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveTextContent(
      "Saudi Arabia",
    );
  });

  it("B2 keeps the typed values after a server error", async () => {
    setSetupControls(withVariant("saveError"));
    const { user } = renderSetup(screenOf());
    await fillValid(user);
    await user.click(submit());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the details. Nothing you typed was lost. Try again.",
    );
    expect(kindRadio(/^Operator/)).toBeChecked();
    expect(await nameInput()).toHaveValue("Sample Telecom");
    expect(route.push).not.toHaveBeenCalled();
  });

  it("B2 keeps the input after a conflict", async () => {
    setSetupControls(withVariant("organisationChanged"));
    const { user } = renderSetup(screenOf());
    await fillValid(user);
    await user.click(submit());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "These details changed since you opened them. Your input is kept; save again to keep it.",
    );
    expect(kindRadio(/^Operator/)).toBeChecked();
    await user.click(submit());
    await waitFor(() => expect(route.push).toHaveBeenCalled());
  });

  it("B2 saves with If-Match, refreshes the session and opens B3", async () => {
    const update = vi.spyOn(organisationService, "updateOrganisation");
    const { user, fake } = renderSetup(screenOf());
    await fillValid(user);
    await user.click(submit());
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(
        `/org/${ORGANISATION_ID}/setup/workspace`,
      ),
    );
    expect(update).toHaveBeenCalledWith(
      ORGANISATION_ID,
      { kind: "operator", country: "SA" },
      expect.objectContaining({ ifMatch: '"1"' }),
    );
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
  });

  it("B2 skips the save when nothing changed", async () => {
    setSetupControls(withVariant("organisationDetailsSaved"));
    const update = vi.spyOn(organisationService, "updateOrganisation");
    const { user } = renderSetup(screenOf());
    await nameInput();
    await user.click(submit());
    await waitFor(() => expect(route.push).toHaveBeenCalled());
    expect(update).not.toHaveBeenCalled();
  });

  it("B2 guards unsaved changes on Back", async () => {
    const store = createUnsavedStore();
    const { user } = renderSetup(
      <UnsavedContext value={store}>{screenOf()}</UnsavedContext>,
    );
    await user.type(await nameInput(), " Ltd");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(store.getState().asking).toBe("leave");
    store.getState().answer(true);
    await waitFor(() =>
      expect(route.push).toHaveBeenCalledWith(`/org/${ORGANISATION_ID}/setup`),
    );
  });

  it("B2 saves from the settings menu without the step line", async () => {
    setSetupControls(withVariant("organisationDetailsSaved"));
    const update = vi.spyOn(organisationService, "updateOrganisation");
    const { user } = renderSetup(screenOf(true));
    const input = await nameInput();
    expect(screen.queryByText("Step 1 of 3")).not.toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "Sample Telecom Group");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(route.push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(route.back).toHaveBeenCalled();
  });

  it("B2 shows the error state and retries", async () => {
    setSetupControls({ scenario: "error" });
    const { user } = renderSetup(screenOf());
    expect(
      await screen.findByText("Couldn't load the organisation details"),
    ).toBeVisible();
    setMockControls(DEFAULT_CONTROLS);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await nameInput()).toHaveValue("Sample Telecom");
  });

  it("B2 keeps what was typed as a draft after the page closes", async () => {
    const first = renderSetup(screenOf());
    const input = await nameInput();
    await first.user.clear(input);
    await first.user.type(input, "Typed Name");
    cleanup();
    renderSetup(screenOf());
    expect(await nameInput()).toHaveValue("Typed Name");
  });
});
// B2's acceptance criteria 1 to 9 and 11 (B2 §13), its error state and the draft of P35.

import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { organisationDetailsSaved } from "../mocks/organisation.fixtures";
import {
  ORGANISATION_ID,
  renderSetup,
  setSetupControls,
  setupWords as words,
  withVariant,
} from "../mocks/setup-test-kit";
import { organisationService } from "../services";
import { OrganisationDetailsScreen } from "./organisation-details-screen";

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92" }),
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
}));

const show = () =>
  renderSetup(
    <OrganisationDetailsScreen
      organisationId={ORGANISATION_ID}
      page="Organisation details"
      words={words.organisation}
      common={words.common}
      access={words.access}
      fromSettings={false}
    />,
  );
const nameInput = () => screen.findByLabelText("Organisation name");
const submit = () => screen.getByRole("button", { name: "Save and continue" });
const elsewhere = {
  ...organisationDetailsSaved,
  kind: "msp" as const,
  version: organisationDetailsSaved.version + 1,
};

beforeEach(() => setSetupControls(withVariant("organisationDetailsSaved")));
afterEach(() => {
  vi.restoreAllMocks();
  setMockControls(DEFAULT_CONTROLS);
});

describe("B2 and another admin's change (code review 3.2)", () => {
  it("B2 sends only what the person changed after a conflict", async () => {
    const { user } = show();
    await user.type(await nameInput(), " Ltd");
    const update = vi
      .spyOn(organisationService, "updateOrganisation")
      .mockRejectedValueOnce(appError("conflict", { status: 412 }));
    vi.spyOn(organisationService, "getOrganisation").mockResolvedValue(
      elsewhere,
    );
    await user.click(submit());
    await screen.findByRole("alert");
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: /MSP/ })).toBeChecked(),
    );
    await act(() => user.click(submit()));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(2));
    expect(update.mock.calls[1]?.[1]).toEqual({
      name: `${organisationDetailsSaved.name} Ltd`,
    });
  });

  it("B2 brings back only what the person changed, over what the server holds now", async () => {
    const { user } = show();
    await user.type(await nameInput(), " Ltd");
    vi.spyOn(organisationService, "getOrganisation").mockResolvedValue(
      elsewhere,
    );
    cleanup();
    show();
    expect(await nameInput()).toHaveValue(
      `${organisationDetailsSaved.name} Ltd`,
    );
    expect(screen.getByRole("radio", { name: /MSP/ })).toBeChecked();
  });
});
// B2 against a lost update: after a 412 the untouched fields follow the server, and the draft and the save hold only what was changed.

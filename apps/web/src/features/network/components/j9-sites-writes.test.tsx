import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderSites,
  resetSites,
  testSitesWords,
  withSites,
  withSitesVariant,
} from "../mocks/sites-test-kit";
import {
  SITES_IMPORT_ERRORS,
  SITES_SAVE_CONFLICT,
} from "../mocks/sites-variants";
import { sitesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/sites",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testSitesWords();
const WAIT = { timeout: 4000 };
const csv = (name: string) =>
  new File(["cell_name,site\n"], name, { type: "text/csv" });

async function importFile(name: string) {
  const user = userEvent.setup({ applyAccept: false });
  await screen.findAllByText("NR_0412_2", {}, WAIT);
  await user.click(screen.getByRole("button", { name: words.import }));
  await user.upload(
    screen.getByLabelText(words.importPanel.inputLabel),
    csv(name),
  );
  await user.click(
    screen.getByRole("button", { name: words.importPanel.start }),
  );
}

async function openEditor() {
  const user = userEvent.setup();
  const [correct] = await screen.findAllByRole(
    "button",
    { name: "Correct NR_0412_2" },
    WAIT,
  );
  await user.click(correct!);
  const drawer = await screen.findByRole(
    "dialog",
    { name: "Correct NR_0412_2" },
    WAIT,
  );
  return { user, drawer: within(drawer) };
}

beforeEach(() => withSites());

afterEach(() => {
  cleanup();
  resetSites();
  vi.restoreAllMocks();
});

describe("J9 Sites and cells writes", () => {
  it("J9 imports a file and shows its result", async () => {
    renderSites();
    await importFile("sites-north.csv");
    expect(
      await screen.findByText(words.importPanel.doneTitle, {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText("1 sites added · 3 cells updated · 0 rows skipped."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Import finished · 3 cells updated"),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText("NR_0921_1", {}, WAIT)).length,
    ).toBeGreaterThan(0);
  });

  it("J9 imports a file and lists its skipped rows", async () => {
    withSitesVariant(SITES_IMPORT_ERRORS);
    renderSites();
    await importFile("sites-north.csv");
    expect(
      await screen.findByText("3 rows were skipped.", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Row 14: Azimuth must be 0 to 359."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Row 41: Cell name is missing."),
    ).toBeInTheDocument();
  });

  it("J9 refuses a file of another type", async () => {
    renderSites();
    const user = userEvent.setup({ applyAccept: false });
    await screen.findAllByText("NR_0412_2", {}, WAIT);
    await user.click(screen.getByRole("button", { name: words.import }));
    await user.upload(
      screen.getByLabelText(words.importPanel.inputLabel),
      csv("sites.pdf"),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      words.importPanel.wrongType,
    );
    expect(
      screen.getByRole("button", { name: words.importPanel.start }),
    ).toBeDisabled();
  });

  it("J9 corrects a row", async () => {
    const correct = vi.spyOn(sitesService, "correct");
    renderSites();
    const { user, drawer } = await openEditor();
    const azimuth = drawer.getByLabelText(words.editor.azimuth);
    await user.clear(azimuth);
    await user.type(azimuth, "400");
    await user.click(screen.getByRole("button", { name: words.editor.save }));
    expect(await drawer.findByText(words.rules.azimuth)).toBeInTheDocument();
    expect(correct).not.toHaveBeenCalled();
    await user.clear(azimuth);
    await user.type(azimuth, "125");
    await user.click(screen.getByRole("button", { name: words.editor.save }));
    expect(
      await screen.findByText("Cell saved · NR_0412_2", {}, WAIT),
    ).toBeInTheDocument();
    const [, cellId, change, options] = correct.mock.calls[0]!;
    expect(cellId).toBe(4182);
    expect(change).toEqual({ azimuth_deg: 125 });
    expect(options.ifMatch).toBe('"2"');
    const row = document.querySelector<HTMLElement>('tr[data-cell="4182"]');
    expect(within(row!).getAllByText("125°").length).toBeGreaterThan(0);
  });

  it("J9 says when someone else changed the cell", async () => {
    withSitesVariant(SITES_SAVE_CONFLICT);
    renderSites();
    const { user, drawer } = await openEditor();
    const band = drawer.getByLabelText(words.editor.band);
    await user.clear(band);
    await user.type(band, "n41");
    await user.click(screen.getByRole("button", { name: words.editor.save }));
    expect(
      await screen.findByText(words.editor.conflict, {}, WAIT),
    ).toBeInTheDocument();
  });
});
// J9's write tests (J9 §13): an import with its summary and skipped rows, a refused file, a correction with If-Match, and a 412.

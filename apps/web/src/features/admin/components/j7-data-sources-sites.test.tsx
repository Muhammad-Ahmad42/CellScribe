import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { WS } from "@/lib/reads/mocks/page-test-kit";

import {
  renderJ7,
  setJ7Controls,
  withJ7Controls,
} from "../mocks/data-sources-test-kit";
import { dataSourcesImportsService } from "../services";

const sitesSection = () =>
  screen.findByRole("region", { name: "Sites and cells" });

function choose(name: string, size = 1100000) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("No file input");
  const file = new File(["x"], name);
  Object.defineProperty(file, "size", { value: size });
  fireEvent.change(input, { target: { files: [file] } });
}

describe("J7 · Sites and cells", () => {
  withJ7Controls();

  it("J7 imports the site list", async () => {
    const upload = vi.spyOn(dataSourcesImportsService, "upload");
    const user = userEvent.setup();
    renderJ7();
    const section = within(await sitesSection());
    expect(
      await section.findByText("sites-north.xlsx · 18 Nov 2026 · 07:55"),
    ).toBeInTheDocument();
    expect(
      section.getByText("318 sites · 956 cells · 6 groups"),
    ).toBeInTheDocument();
    choose("sites-north-bad-rows.xlsx");
    expect(
      await section.findByRole("progressbar", {
        name: "Uploading sites-north-bad-rows.xlsx",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Sites imported · 316 sites, 952 cells, 6 groups",
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(
      section.getByText("316 sites, 952 cells and 6 groups · 4 rows rejected"),
    ).toBeInTheDocument();
    expect(
      await section.findByText("Rejected rows · sites-north-bad-rows.xlsx"),
    ).toBeInTheDocument();
    expect(
      section.getAllByText("Latitude or longitude is missing").length,
    ).toBeGreaterThan(0);
    expect(section.getByText("Showing 3 of 4")).toBeInTheDocument();
    await user.click(section.getByRole("button", { name: "Show more rows" }));
    expect(await section.findByText("Showing 4 of 4")).toBeInTheDocument();
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("J7 imports the site list: a wrong type is never sent", async () => {
    const upload = vi.spyOn(dataSourcesImportsService, "upload");
    renderJ7();
    const section = within(await sitesSection());
    await section.findByText("318 sites · 956 cells · 6 groups");
    choose("sites.pdf");
    expect(await section.findByText("Wrong type")).toBeInTheDocument();
    expect(section.getByText("Use a CSV or XLSX file.")).toBeInTheDocument();
    choose("sites.csv", 60 * 1000 * 1000);
    expect(await section.findByText("Too large")).toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
  });

  it("J7 hands the site list to J9 at V1", async () => {
    setJ7Controls({ release: "v1" });
    renderJ7();
    const section = within(await sitesSection());
    expect(
      section.getByText("Sites and cells have their own page."),
    ).toBeInTheDocument();
    expect(section.queryByText("Choose a file")).not.toBeInTheDocument();
  });

  it("J7 shows Back to setup when opened from the checklist", async () => {
    renderJ7("?from=setup");
    const back = await screen.findByRole("link", { name: "Back to setup" });
    expect(back).toHaveAttribute("href", `/w/${WS}/setup`);
  });
});
// J7's site list tests (J7 §13, AC 7 to 9): an import with progress, counts and rejected rows, refused files, V1 and Back to setup.

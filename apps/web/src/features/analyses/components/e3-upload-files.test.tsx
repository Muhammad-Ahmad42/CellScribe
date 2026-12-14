import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EARLIER_LOAD_ID, REJECTED_LOAD_ID } from "../mocks/files.fixtures";
import {
  access,
  chooseFiles,
  fileNamed,
  pass,
  progressWords,
  renderAnalysisPage,
  setControls,
  uploadWords,
  WS,
} from "../mocks/start-upload-test-kit";
import { UploadFilesPage } from "./upload-files-page";
import { UploadProgressHost } from "./upload-progress-host";

const place = vi.hoisted(() => ({ pathname: "/w/ws/analyses/uploads" }));
vi.mock("next/navigation", () => ({
  usePathname: () => place.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const UPLOADS = `/w/${WS}/analyses/uploads`;

function renderUploads(search = "") {
  place.pathname = UPLOADS;
  return renderAnalysisPage(
    <>
      <UploadFilesPage workspaceId={WS} words={uploadWords} access={access} />
      <UploadProgressHost workspaceId={WS} words={progressWords} />
    </>,
    { search },
  );
}

const files = () => within(screen.getByRole("list", { name: "Files" }));

async function uploadAndSettle(container: HTMLElement, names: string[]) {
  chooseFiles(
    container,
    names.map((name) => fileNamed(name)),
  );
  await pass(12000 * names.length);
}

describe("E3 Upload files", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setControls();
  });
  afterEach(() => vi.useRealTimers());

  it("E3 refuses a wrong type or an oversized file before sending", async () => {
    const { container } = renderUploads();
    await screen.findByRole("heading", { name: "Upload files", level: 1 });
    chooseFiles(container, [
      fileNamed("notes.txt"),
      fileNamed("big.csv", 60),
      fileNamed("KPI_NR_17Nov.xlsx"),
    ]);
    expect(
      await screen.findByText("Use a CSV or XLSX file."),
    ).toBeInTheDocument();
    expect(files().getByText("Wrong type")).toBeInTheDocument();
    expect(files().getByText("Too large")).toBeInTheDocument();
    expect(
      files().getByText("Larger than the 50 MB limit."),
    ).toBeInTheDocument();
    expect(files().getAllByRole("listitem")).toHaveLength(3);
    expect(
      screen.queryByRole("button", { name: "Clear finished" }),
    ).not.toBeInTheDocument();
  });

  it("E3 shows a refused duplicate with when it was loaded", async () => {
    const { container } = renderUploads();
    await uploadAndSettle(container, ["KPI_NR_16Nov.xlsx"]);
    expect(files().getByText("Duplicate")).toBeInTheDocument();
    expect(
      files().getByText("Already loaded on 16 Nov at 06:12, so it was refused"),
    ).toBeInTheDocument();
    const link = files().getByRole("link", {
      name: "Check data health, KPI_NR_16Nov.xlsx",
    });
    expect(link).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/loads/${EARLIER_LOAD_ID}`,
    );
  });

  it("E3 points a failed file to the page that fixes it", async () => {
    const { container } = renderUploads("?from=new-analysis");
    await uploadAndSettle(container, [
      "KPI-unknown-format.csv",
      "KPI-bad-rows.xlsx",
    ]);
    expect(
      files().getByText("CellScribe doesn't recognise this file's columns."),
    ).toBeInTheDocument();
    expect(
      files().getByRole("link", {
        name: /^Open file formats and mapping, KPI-unknown/,
      }),
    ).toHaveAttribute("href", `/w/${WS}/settings/file-formats`);
    expect(
      files().getByText("The file couldn't be read: 214 rows were rejected."),
    ).toBeInTheDocument();
    expect(
      files().getByRole("link", {
        name: "Check data health, KPI-bad-rows.xlsx",
      }),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/loads/${REJECTED_LOAD_ID}?from=new-analysis`,
    );
  });

  it("E3 shows the way back to where it was opened from", async () => {
    const setup = renderUploads("?from=setup");
    expect(
      await screen.findByRole("link", { name: "Back to setup" }),
    ).toHaveAttribute("href", `/w/${WS}/setup`);
    setup.unmount();
    renderUploads("?from=new-analysis");
    expect(
      await screen.findByRole("link", { name: "Back to Start analysis" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/new`);
  });

  it("E3 keeps the first ten files and says why", async () => {
    const { container } = renderUploads();
    await screen.findByRole("heading", { name: "Upload files", level: 1 });
    chooseFiles(
      container,
      Array.from({ length: 11 }, (_, n) => fileNamed(`KPI_${n}.csv`)),
    );
    expect(await screen.findByText(uploadWords.tooMany)).toBeInTheDocument();
    expect(files().getAllByRole("listitem")).toHaveLength(10);
  });

  it("E3 removes a file before it reaches CellScribe", async () => {
    const { container } = renderUploads();
    await screen.findByRole("heading", { name: "Upload files", level: 1 });
    chooseFiles(container, [fileNamed("a.csv"), fileNamed("b.csv")]);
    (await screen.findByRole("button", { name: "Remove b.csv" })).click();
    expect(await screen.findByText("b.csv removed")).toBeInTheDocument();
    expect(
      files().getAllByRole("listitem")[0]?.querySelector("button, a"),
    ).toHaveFocus();
  });

  it("E3 starts sending as soon as files are chosen", async () => {
    const { container } = renderUploads();
    await screen.findByRole("heading", { name: "Upload files", level: 1 });
    chooseFiles(container, [fileNamed("KPI_NR_17Nov.xlsx")]);
    expect(
      await screen.findByRole("button", { name: /^Uploading \d+ of 1$/ }),
    ).toBeInTheDocument();
    await pass(12000);
    expect(files().getByText("Loaded")).toBeInTheDocument();
  });

  it("E3 announces each file's result once", async () => {
    const { container } = renderUploads();
    await uploadAndSettle(container, ["KPI_NR_17Nov.xlsx"]);
    expect(files().getByText("Loaded")).toBeInTheDocument();
    expect(
      files().getByText("Data health 92 of 100 · 17 Nov"),
    ).toBeInTheDocument();
    const statuses = screen
      .getAllByRole("status")
      .map((each) => each.textContent ?? "");
    const said = statuses.filter((text) => text.includes("KPI_NR_17Nov.xlsx"));
    expect(said).toHaveLength(1);
    expect(said.join(" ")).not.toMatch(/%/);
  });
});
// E3's unit tests: the browser's checks, the duplicate, the failed files' links, the way back, ten at a time, remove, one announcer.

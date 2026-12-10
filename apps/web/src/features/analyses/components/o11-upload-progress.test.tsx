import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const place = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({
  usePathname: () => place.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

function renderAway(variant: string | null = null) {
  setControls(variant);
  place.pathname = `/w/${WS}`;
  return renderAnalysisPage(
    <>
      <UploadFilesPage workspaceId={WS} words={uploadWords} access={access} />
      <UploadProgressHost workspaceId={WS} words={progressWords} />
    </>,
  );
}

async function upload(container: HTMLElement, names: string[]) {
  await screen.findByRole("heading", { name: "Upload files", level: 1 });
  chooseFiles(
    container,
    names.map((name) => fileNamed(name)),
  );
  (await screen.findByRole("button", { name: /^Upload \d+ files?$/ })).click();
  return within(await screen.findByRole("region", { name: "Uploads" }));
}

describe("O11 Upload progress", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("O11 shows each file's progress and checks", async () => {
    const { container } = renderAway();
    const panel = await upload(container, ["KPI_NR_17Nov.xlsx"]);
    await pass(300);
    expect(panel.getByText("Uploading · 20%")).toBeInTheDocument();
    expect(
      panel.getByRole("progressbar", {
        name: "Upload progress, KPI_NR_17Nov.xlsx",
      }),
    ).toHaveAttribute("aria-valuenow", "20");
    await pass(2200);
    expect(panel.getByText("Checking the file")).toBeInTheDocument();
    await pass(6000);
    expect(panel.getByText("Loaded")).toBeInTheDocument();
    expect(
      panel.getByRole("link", { name: "Check data health, KPI_NR_17Nov.xlsx" }),
    ).toBeInTheDocument();
  });

  it("O11 sums up the upload", async () => {
    const { container } = renderAway();
    const panel = await upload(container, [
      "KPI_NR_17Nov.xlsx",
      "KPI_NR_16Nov.xlsx",
      "KPI-bad-rows.xlsx",
    ]);
    expect(panel.getByText("Uploading 1 of 3")).toBeInTheDocument();
    await pass(30000);
    const summary = panel.getByText(/of 3 files loaded/).closest("span");
    expect(summary).toHaveTextContent(
      "1 of 3 files loaded · 1 failed · 1 refused",
    );
  });

  it("O11 shows the upload limits", async () => {
    const { container } = renderAway();
    const panel = await upload(container, ["KPI_NR_17Nov.xlsx"]);
    expect(
      panel.getByText("CSV or XLSX · up to 50 MB a file · 10 files at a time"),
    ).toBeInTheDocument();
    expect(
      panel.getByRole("link", { name: "Open Upload files" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/uploads`);
  });

  it("O11 stops and retries a file", async () => {
    const { container } = renderAway("uploadDropped");
    const panel = await upload(container, ["KPI_NR_17Nov.xlsx"]);
    await pass(1000);
    expect(
      panel.getByText(
        "The connection dropped. Try again; the file won't be loaded twice.",
      ),
    ).toBeInTheDocument();
    panel.getByRole("button", { name: "Retry KPI_NR_17Nov.xlsx" }).click();
    await pass(300);
    expect(panel.getByText("Uploading · 20%")).toBeInTheDocument();
    panel
      .getByRole("button", { name: "Stop uploading KPI_NR_17Nov.xlsx" })
      .click();
    expect(
      await screen.findByText("Upload stopped · KPI_NR_17Nov.xlsx"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Files" }),
    ).not.toBeInTheDocument();
  });

  it("O11 closes without stopping the uploads", async () => {
    const { container } = renderAway("fileWillFail");
    const panel = await upload(container, ["KPI_NR_17Nov.xlsx"]);
    panel.getByRole("button", { name: "Close uploads" }).click();
    expect(
      await screen.findByText(
        "Uploads go on. Open Upload files to follow them.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Uploads" }),
    ).not.toBeInTheDocument();
    await pass(5500);
    const toast = await screen.findByText(
      /KPI_NR_17Nov\.xlsx failed\. Couldn't finish checking this file/,
    );
    expect(toast).toBeInTheDocument();
    screen.getByRole("button", { name: "Show uploads" }).click();
    const shown = await screen.findByRole("region", { name: "Uploads" });
    expect(
      within(shown).getByRole("button", { name: "Hide files" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("O11 leaves focus with the page", async () => {
    const { container } = renderAway();
    const panel = await upload(container, ["KPI_NR_17Nov.xlsx"]);
    const region = screen.getByRole("region", { name: "Uploads" });
    expect(region).not.toContainElement(document.activeElement as HTMLElement);
    expect(region).not.toHaveAttribute("aria-modal");
    const toggle = panel.getByRole("button", { name: "Hide files" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    toggle.click();
    expect(
      await panel.findByRole("button", { name: "Show files" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("O11 announces each milestone once", async () => {
    const { container } = renderAway();
    await upload(container, ["KPI_NR_16Nov.xlsx"]);
    await pass(3000);
    const said = screen
      .getAllByRole("status")
      .map((each) => each.textContent ?? "");
    const refused = said.filter((text) =>
      text.includes("refused: already loaded on 16 Nov at 06:12."),
    );
    expect(refused).toHaveLength(1);
    expect(said.join(" ")).not.toMatch(/\d+%/);
  });
});
// O11's unit tests: progress then checks, the summary, the limits, stop and retry, close with a failure while hidden, focus, one announcer.

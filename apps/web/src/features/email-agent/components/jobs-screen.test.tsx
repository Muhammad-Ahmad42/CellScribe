import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  JOB_EMAIL_ID,
  JOB_NR_LOAD_ID,
  JOB_REPORT_ID,
  JOB_RUN_ID,
  jobsFixtures,
} from "../mocks/jobs.fixtures";
import { finishMockJob, startMockJob } from "../mocks/jobs-mock-state";
import { renderJobs, setJobsControls } from "../mocks/jobs-test-kit";
import { jobsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const WS = NORTH.id;
const engineer = { rolePreset: "engineer" };

const table = () => screen.findByRole("table", {}, WAIT);
const bodyRows = async () =>
  within(await table())
    .getAllByRole("row")
    .slice(1);
const rowOf = async (id: string) =>
  (await bodyRows()).find((row) => row.querySelector(`#job-row-label-${id}`));

describe("F4 · Processing queue", () => {
  beforeEach(() => setJobsControls(engineer));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F4 lists jobs with their step, state and attempts", async () => {
    renderJobs();
    const analyse = await rowOf("1843");
    for (const text of ["Analyse a day", "Rank by impact", "Running"]) {
      expect(analyse).toHaveTextContent(text);
    }
    expect(analyse).toHaveTextContent("1 of 5");
    expect(analyse).toHaveTextContent("since 08:36");
    const failed = await rowOf("1838");
    expect(failed).toHaveTextContent(
      "Stopped after 3 attempts. Reference 7f3a91c2.",
    );
    expect(failed).toHaveTextContent("3 of 3");
    expect(failed).toHaveTextContent("failed 08:12");
    expect(await rowOf("1848")).toHaveTextContent("retry at 08:44");
    expect(await rowOf("1850")).toHaveTextContent("waiting 4 min");
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("combobox", { name: "State" }));
    for (const name of [
      "All · 8",
      "Running · 3",
      "Waiting · 4",
      "Failed · 1",
    ]) {
      expect(await screen.findByRole("option", { name })).toBeVisible();
    }
    await user.keyboard("{Escape}");
    expect(screen.getByText("Showing 8 jobs")).toBeVisible();
  });

  it("F4 shows a dash that says Not started when a job has no step", async () => {
    renderJobs();
    const waiting = await rowOf("1850");
    expect(within(waiting!).getByText("Not started")).toBeInTheDocument();
  });

  it("F4 orders and pages jobs", async () => {
    const [first] = jobsFixtures.list;
    const page = (from: number, count: number) =>
      Array.from({ length: count }, (_, index) => ({
        ...first!,
        id: String(2000 + from + index),
      }));
    const list = vi
      .spyOn(jobsService, "listJobs")
      .mockResolvedValueOnce({ data: page(0, 50), next_cursor: "50" })
      .mockResolvedValueOnce({ data: page(50, 3), next_cursor: null });
    renderJobs();
    expect(await bodyRows()).toHaveLength(50);
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Show more jobs" }));
    await waitFor(() =>
      expect(screen.getByText("Showing 53 jobs")).toBeVisible(),
    );
    expect(list.mock.calls[0]?.[1]).toMatchObject({ limit: 50 });
    expect(list.mock.calls[1]?.[1]).toMatchObject({ cursor: "50" });
    expect(screen.queryByRole("button", { name: "Show more jobs" })).toBeNull();
  });

  it("F4 puts failed jobs first, then running, then waiting", async () => {
    renderJobs();
    const words = (await bodyRows()).map(
      (row) => /Failed|Running|Waiting/.exec(row.textContent)?.[0],
    );
    expect(words).toEqual([
      ...["Failed", "Running", "Running", "Running"],
      ...["Waiting", "Waiting", "Waiting", "Waiting"],
    ]);
  });

  it("F4 opens the page of a job", async () => {
    renderJobs();
    const href = async (id: string) =>
      (await rowOf(id))?.querySelector("a")?.getAttribute("href");
    expect(await href("1843")).toBe(`/w/${WS}/analyses/${JOB_RUN_ID}/progress`);
    expect(await href("1842")).toBe(
      `/w/${WS}/analyses/loads/${JOB_NR_LOAD_ID}`,
    );
    expect(await href("1850")).toBe(
      `/w/${WS}/email-agent/emails/${JOB_EMAIL_ID}`,
    );
    expect(await href("1847")).toBe(`/w/${WS}/reports/${JOB_REPORT_ID}`);
    expect(await href("1849")).toBeUndefined();
  });

  it("F4 lists files in progress", async () => {
    renderJobs();
    const side = await screen.findByRole("complementary", {
      name: "Files in progress",
    });
    const link = await within(side).findByRole(
      "link",
      { name: /KPI_NR_18Nov\.xlsx/ },
      WAIT,
    );
    expect(link).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/loads/${JOB_NR_LOAD_ID}`,
    );
    expect(within(side).getByText("KPI_TA_18Nov.xlsx")).toBeVisible();
    expect(within(side).queryByRole("link", { name: /KPI_TA/ })).toBeNull();
  });

  it("F4 follows live job events", async () => {
    renderJobs();
    await table();
    act(() => startMockJob("1849"));
    const user = userEvent.setup();
    const countOf = async (name: string) => {
      await user.click(screen.getByRole("combobox", { name: "State" }));
      const option = await screen.findByRole("option", { name });
      await user.keyboard("{Escape}");
      return option;
    };
    await waitFor(
      async () => expect(await countOf("Running · 4")).toBeTruthy(),
      WAIT,
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Receive a file running",
      ),
    );
    act(() => finishMockJob("1842"));
    await waitFor(
      () => expect(screen.queryByText("KPI_NR_18Nov.xlsx")).toBeNull(),
      WAIT,
    );
    expect(await countOf("Running · 3")).toBeTruthy();
  });

  it("F4 marks a long wait", async () => {
    renderJobs();
    const long = await rowOf("1849");
    expect(long).toHaveTextContent("waiting 14 min");
    expect(within(long!).getByText("waiting 14 minutes")).toBeInTheDocument();
    expect(within(long!).getByText("Long wait")).toBeInTheDocument();
    const short = await rowOf("1850");
    expect(within(short!).queryByText("Long wait")).toBeNull();
  });
});
// Unit tests of F4's table: the rows with their step, state and attempts, the order, the pages, each job's page, the files and live events.

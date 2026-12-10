import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { emailsFixtures } from "../mocks/emails.fixtures";
import {
  holdReferenceMorning,
  holdWithout,
  renderWithUrl,
  settled,
  testEmailsWords,
  WS,
} from "../mocks/emails-test-kit";
import { emailsService } from "../services";
import { resetMockEmails } from "../services/emails-service.mock";
import { EmailsPage } from "./emails-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testEmailsWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };
const PROCESSING = "019a8d2b-2f3a-7b4c-8d5e-6f7a8b9c0d01";

function open(search = "") {
  renderWithUrl(<EmailsPage workspaceId={WS} words={words} access={access} />, {
    search,
  });
}

const table = () => screen.findByRole("table", {}, WAIT);
const row = async (subject: string) =>
  within(await table())
    .getAllByText(subject)[0]!
    .closest("tr") as HTMLElement;

const ALARM = "Ring R-12 transport alarm, 23 cells";
const REGULATOR = "North region: service availability for week 46";

describe("F2 · Emails, states", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp" });
    resetMockEmails();
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F2 shows each email state with its detail", async () => {
    open();
    const cases: [string, string[]][] = [
      [
        "PSCell change success, North cluster, last 7 days",
        ["Processing", "Running tools"],
      ],
      ["NR_0412_2: why did PSCell change success drop?", ["Sent", "07:02"]],
      [
        "Fwd: Slow data every evening, Sector 7, Riverside",
        ["Waiting", "Care lead · 1 h"],
      ],
      ["Account statement", ["Quarantined", "Not on the allowlist"]],
      [
        "DL throughput on NR_0415_1 since Monday",
        ["Failed", "Delivery failed"],
      ],
      ["Can you check the north cluster?", ["Asked the sender", "07:51"]],
      [
        "CR done: tilt change on 12 cells",
        ["Handed to a person", "Rule for this type"],
      ],
    ];
    for (const [subject, texts] of cases) {
      const found = await row(subject);
      for (const text of texts) expect(found).toHaveTextContent(text);
    }
  });

  it("F2 shows V1 items only with their flags", async () => {
    open();
    expect(await row(ALARM)).toHaveTextContent("Handed to a person");
    expect(await row(REGULATOR)).toHaveTextContent("Handed to a person");
    const waiting = (rows: typeof emailsFixtures.list) =>
      rows.filter(({ state }) => state === "waiting").length;
    expect(waiting(emailsFixtures.listV1) - waiting(emailsFixtures.list)).toBe(
      2,
    );
  });

  it("F2 shows V1 items only with their flags: who waits and for how long", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "v1" });
    open();
    expect(await row(ALARM)).toHaveTextContent("Waiting");
    expect(await row(ALARM)).toHaveTextContent("NOC duty manager · 30 min");
    expect(await row(REGULATOR)).toHaveTextContent("Waiting");
    expect(await row(REGULATOR)).toHaveTextContent("You · 40 min");
  });

  it("F2 explains a subject a role cannot open", async () => {
    holdWithout("agent_runs.read");
    open();
    const found = await row("Account statement");
    expect(within(found).queryByRole("link")).toBeNull();
    const text = within(found).getByText("Account statement");
    expect(text).toHaveAccessibleDescription(
      "Your role can't open the email run.",
    );
  });

  it("F2 opens an email run from its subject", async () => {
    open();
    const found = await row("Daily KPI report, North region");
    const link = within(found).getByRole("link", {
      name: "Daily KPI report, North region, open the email run",
    });
    expect(link).toHaveAttribute(
      "href",
      `/w/${WS}/email-agent/emails/019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01`,
    );
  });

  it("F2 shows the rate limit with the wait", async () => {
    vi.spyOn(emailsService, "listEmails").mockRejectedValue(
      structuredClone(problemFixtures.rateLimited),
    );
    open();
    expect(
      await screen.findByText(/Too many requests/, {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("F2 refreshes rows on live events", async () => {
    open();
    await table();
    const live = within(
      screen.getByRole("region", { name: "Emails" }),
    ).getByRole("status");
    expect(live).toHaveTextContent("");
    act(() =>
      emitMockLiveEvent({
        type: "reply.updated",
        resource_type: "email",
        resource_id: PROCESSING,
        version: "2",
      }),
    );
    await waitFor(async () => {
      const found = await row(
        "PSCell change success, North cluster, last 7 days",
      );
      expect(found).toHaveTextContent("Sent");
    }, WAIT);
    await settled();
    expect(live).toHaveTextContent(
      "PSCell change success, North cluster, last 7 days, sent",
    );
  });
});
// Unit tests of F2's states: each state with its detail, V1 items by flag, the plain subject, the rate limit and the live refresh.

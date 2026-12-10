import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";

import { SOUTH_REPLY_ID } from "../mocks/reply-analysis";
import { RIVERSIDE_REPLY_ID } from "../mocks/reply-others";
import { regulatorDesk } from "../mocks/reply-regulator";
import {
  bannerText,
  renderReply,
  setReplyControls,
  shownText,
} from "../mocks/reply-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const ready = () => screen.findByRole("heading", { level: 1 }, WAIT);

const button = (name: string) => screen.getByRole("button", { name });

async function reasonOf(name: string) {
  const user = userEvent.setup();
  await user.hover(button(name));
  const reason = (await screen.findByRole("tooltip", {}, WAIT)).textContent;
  await user.keyboard("{Escape}");
  await vi.waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  return reason;
}

describe("F5 · Reply review", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setReplyControls());

  it("F5 shows the board's default state", async () => {
    renderReply();
    expect(await ready()).toHaveTextContent("Reply to the regulator desk");
    expect(bannerText()).toBe(
      "External reply: a manager approves. You are the named approver. Nothing is sent until you approve.",
    );
    expect(screen.getByText("6 of 6 figures match")).toBeInTheDocument();
    expect(screen.getByText("Sender on the allowlist")).toBeInTheDocument();
    expect(screen.getByText("No cause in the files")).toBeInTheDocument();
    expect(button("99.31%, open its source")).toBeInTheDocument();
    expect(button("Open the source rows: kpi row 174")).toBeInTheDocument();
    expect(screen.getByText("Outside your company")).toBeInTheDocument();
  });

  it("F5 names the time zone without new visible text", async () => {
    renderReply();
    await ready();
    const times = [...document.querySelectorAll("time")];
    expect(times.map(shownText)).toEqual([
      "Today 07:05",
      "07:22",
      "07:22",
      "07:22",
      "40 min",
    ]);
    expect(
      times.map((time) => time.querySelector(".sr-only")?.textContent),
    ).toEqual([
      "18 Nov 2026 · 07:05, Asia/Riyadh (UTC+03:00)",
      "07:22, Asia/Riyadh time",
      "07:22, Asia/Riyadh time",
      "07:22, Asia/Riyadh time",
      "40 minutes",
    ]);
    for (const time of times) expect(time).toHaveAttribute("datetime");
    if (times[0]) await userEvent.setup().hover(times[0]);
    expect(await screen.findByRole("tooltip", {}, WAIT)).toHaveTextContent(
      "Asia/Riyadh (UTC+03:00)",
    );
  });

  it("F5 sanitises the incoming email before display", async () => {
    setReplyControls({ variants: { emailAgent: "replyUnsafeHtml" } });
    renderReply();
    const frame = await screen.findByTitle(
      "North region: service availability for week 46",
      {},
      WAIT,
    );
    await vi.waitFor(
      () => expect(frame.getAttribute("srcdoc")).toContain("weekly"),
      WAIT,
    );
    const html = frame.getAttribute("srcdoc") ?? "";
    const body = html.slice(html.indexOf("<body"));
    expect(body).toContain("Week 46 is due today.");
    expect(body).not.toMatch(
      /<(script|img|a|form|input|iframe|object|embed|video|source|svg|image|base|link|meta|style)\b/,
    );
    expect(body).not.toMatch(/\son\w+=|https?:|javascript:|alert\(/);
    expect(frame).toHaveAttribute("sandbox", "");
  });

  it("F5 holds back a reply whose figure fails the number check", async () => {
    setReplyControls({ variants: { emailAgent: "replyFigureHeld" } });
    renderReply();
    await ready();
    expect(screen.getByText("5 of 6 figures match")).toBeInTheDocument();
    expect(
      screen.getByText(/Held back: 0\.62%; the source rows say 0\.64%\./),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "0.62%, open its source" }),
    ).toBeNull();
    expect(button("Approve and send")).toHaveAttribute("aria-disabled", "true");
    expect(await reasonOf("Approve and send")).toBe(
      "A figure doesn't match its source rows.",
    );
    expect(button("Edit")).not.toHaveAttribute("aria-disabled");
  });

  it("F5 shows who must approve and since when", async () => {
    renderReply({ replyId: RIVERSIDE_REPLY_ID });
    await ready();
    expect(bannerText()).toBe(
      "Complaint replies: the care lead approves. Waiting for Care lead since 07:40. Nothing is sent until they approve.",
    );
    const release = screen.getByRole("region", { name: "Release" });
    expect(
      within(release).getByText("Waiting for Care lead"),
    ).toBeInTheDocument();
    expect(await reasonOf("Approve and send")).toBe(
      "This reply waits for Care lead.",
    );
  });

  it.each([
    [
      "engineer",
      "",
      "Needs the Manager role.",
      "Needs the Reviewer or Manager role.",
    ],
    [
      "viewer",
      "",
      "Needs the Manager role.",
      "Needs the Reviewer or Manager role.",
    ],
    [
      "engineer",
      "complaintRiversideForYou",
      "Needs the Care agent, Reviewer or Manager role.",
      "Needs the Reviewer or Manager role.",
    ],
    ["reviewer", "", "Needs the Manager role.", null],
  ])(
    "F5 explains the actions a role cannot take: %s %s",
    async (rolePreset, variant, decide, edit) => {
      setReplyControls({ rolePreset, variants: { emailAgent: variant } });
      renderReply();
      await ready();
      for (const name of ["Approve and send", "Reject"]) {
        expect(button(name)).toHaveAttribute("aria-disabled", "true");
        expect(button(name)).toHaveAccessibleDescription(decide);
        button(name).focus();
        expect(button(name)).toHaveFocus();
      }
      if (edit === null) {
        expect(button("Edit")).not.toHaveAttribute("aria-disabled");
      } else {
        expect(button("Edit")).toHaveAccessibleDescription(edit);
      }
    },
  );

  it.each([
    ["", "Approvals", "/approvals"],
    ["?from=sent-replies", "Sent replies", "/email-agent/replies"],
    ["?from=complaints", "Complaints", "/email-agent/complaints"],
  ])("F5 shows its breadcrumbs: %s", async (search, middle, path) => {
    renderReply({ replyId: SOUTH_REPLY_ID, search });
    await ready();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    const links = within(crumbs)
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]);
    expect(links).toEqual([
      ["Email agent", expect.stringMatching(/\/email-agent$/)],
      [middle, expect.stringMatching(new RegExp(`${path}$`))],
    ]);
    expect(crumbs).toHaveTextContent("South region analysis request");
  });

  it("F5 opens the email run, or says why it can't", async () => {
    const first = renderReply();
    await ready();
    expect(
      screen.getByRole("link", { name: "Open the email run" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(
        new RegExp(`/email-agent/emails/${regulatorDesk.email_id}$`),
      ),
    );
    first.unmount();
    setReplyControls({
      rolePreset: "care_agent",
      variants: { emailAgent: "complaintRiverside" },
    });
    renderReply();
    await ready();
    expect(await reasonOf("Open the email run")).toBe(
      "Your role can't open the email run.",
    );
  });
});
// Unit tests of F5 (F5 §13): the default state, times and zone, the body made safe, a held figure, who approves, roles, crumbs, the run.

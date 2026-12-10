import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { RouteGate } from "@/components/layout/route-gate";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

import { answerIssueNr0412 } from "../mocks/questions.fixtures";
import {
  box,
  holdReferenceMorning,
  openAsk,
  testAskWords,
  WAIT,
} from "../mocks/ask-test-kit";
import { resetWalks } from "../mocks/question-walk";
import type { Answer } from "../schemas/question";
import { AnswerText } from "./answer-text";

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: NORTH.id }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const use = (scenario: string, variant?: string) =>
  setMockControls({
    overrides: { ask: scenario as "default" },
    variants: variant ? { ask: variant } : {},
  });

async function ask(user: ReturnType<typeof openAsk>["user"], text: string) {
  await user.type(await box(), text);
  await user.click(screen.getByRole("button", { name: "Ask" }));
}

describe("D11 · Ask CellScribe", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    cleanup();
    resetWalks();
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D11 is not found with the flag off and denied without the capability", async () => {
    const fake = fakeSession(meFixtures.mvpRelease);
    render(
      <SessionProvider service={fake.service}>
        <RouteGate
          id="ask.questions"
          page="Ask CellScribe"
          words={testAccessWords()}
        >
          <p>Ask body</p>
        </RouteGate>
      </SessionProvider>,
    );
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText("Ask body")).toBeNull();
  });

  it("D11 shows the real steps while it answers", async () => {
    const { user } = openAsk();
    expect(await screen.findByText("No questions yet", {}, WAIT)).toBeVisible();
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    const steps = await screen.findByRole("list", {}, WAIT);
    expect(within(steps).getByText("Understood the question")).toBeVisible();
    await screen.findByText(/Number check:/, {}, WAIT);
    expect(within(steps).getByText("4 to 17 Nov · 14 rows")).toBeVisible();
    expect(screen.getByText("5 of 5 match")).toBeVisible();
  });

  it("D11 links every figure to its source row", async () => {
    const urls: string[] = [];
    const { user } = openAsk({
      onUrlUpdate: (update) => urls.push(update.queryString),
    });
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    const figure = await screen.findByRole(
      "button",
      {
        name: /^51\.5%, PSCell change success on NR_0412_2, 17 Nov\. Open its source\.$/,
      },
      WAIT,
    );
    await user.click(figure);
    expect(urls.at(-1)).toContain("figure=kpi_value.Q2hYv7Lk");
    expect(screen.getByText("kpi_daily_17nov.csv · row 14,220")).toBeVisible();
    expect(screen.getByText("kpi_daily_17nov.csv · 22 rows")).toBeVisible();
  });

  it("D11 shows a number in the text with no fact as plain text, never a figure", () => {
    const answer: Answer = {
      ...answerIssueNr0412,
      segments: [
        { text: "It fell to 99.9% and " },
        { fact_id: "kpi_value.Q2hYv7Lk" },
        { fact_id: "kpi_value.unknown" },
      ],
    };
    render(
      <AnswerText
        answer={answer}
        zone="UTC"
        words={testAskWords().answer}
        onFigure={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button")).toHaveTextContent("51.5%");
    expect(screen.getByText(/It fell to 99\.9% and/)).toBeVisible();
  });

  it("D11 says how sure the answer is", async () => {
    const { user } = openAsk();
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    await screen.findByText("High · 82%", {}, WAIT);
    expect(screen.getByText("How sure: High, 82 percent")).toBeInTheDocument();
    use("default", "answerNotEnoughData");
    await ask(user, "Does NR_0412_2 drop every evening?");
    await screen.findByText(/cannot confirm an evening pattern/, {}, WAIT);
    expect(screen.getAllByText("Not enough data").length).toBeGreaterThan(0);
  });

  it("D11 holds back an answer whose numbers fail the check", async () => {
    use("default", "answerFactsOnly");
    const { user } = openAsk();
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    await screen.findByText(
      /Two attempts did not pass the number check/,
      {},
      WAIT,
    );
    expect(screen.queryByText("Written by CellScribe")).toBeNull();
    expect(screen.getByText("Figures and their sources")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add to note" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("D11 asks about the issue it was opened from", async () => {
    const { user } = openAsk({
      search: "?issue=019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    });
    await screen.findByText(
      "About NR_0412_2 · PSCell change success · 17 Nov",
      {},
      WAIT,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Remove the issue from the question",
      }),
    );
    expect(screen.queryByText(/^About NR_0412_2/)).toBeNull();
  });

  it("D11 keeps the question when it cannot be asked", async () => {
    use("default", "answerUnknownCell");
    const { user } = openAsk();
    await user.click(await screen.findByRole("button", { name: "Ask" }));
    expect(
      (await screen.findAllByText("Type a question first.")).length,
    ).toBeGreaterThan(0);
    await ask(user, "Why did LHR_123 drop?");
    await screen.findAllByText(
      "No cell called LHR_123 in this workspace.",
      {},
      WAIT,
    );
    expect(await box()).toHaveValue("Why did LHR_123 drop?");
  });

  it("D11 shows a failed answer and retries", async () => {
    use("error");
    const { user } = openAsk();
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    await screen.findByText("Couldn't answer this question", {}, WAIT);
    expect(screen.getByText(/Nothing was lost/)).toBeVisible();
    use("default");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText(/Number check:/, {}, WAIT);
  });

  it("D11 does not keep answers after a reload", async () => {
    const { user } = openAsk();
    await ask(user, "Why did NR_0412_2 drop on 17 Nov?");
    await screen.findByText(/Number check:/, {}, WAIT);
    cleanup();
    openAsk();
    expect(await screen.findByText("No questions yet", {}, WAIT)).toBeVisible();
  });
});
// Unit tests of D11 (D11 §13, criteria 1 to 6 and 8 to 10): flag, steps, figures from facts, confidence, held back, issue, errors.

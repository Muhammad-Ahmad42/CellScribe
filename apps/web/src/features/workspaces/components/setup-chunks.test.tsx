import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  renderSetupPage,
  setSetupPage,
  setupPageWords,
} from "../mocks/setup-checklist-kit";
import { SetupChecklistChunk } from "./setup-checklist-chunk";
import { SetupCompleteChunk } from "./setup-complete-chunk";

const code = vi.hoisted(() => ({ fails: false }));

function arrive<T>(part: T): T {
  if (code.fails) throw new Error("the chunk did not load");
  return part;
}

vi.mock("./setup-checklist", () => ({
  get SetupChecklist() {
    return arrive(() => <p>the checklist</p>);
  },
}));

vi.mock("./setup-complete-summary", () => ({
  get SetupCompleteSummary() {
    return arrive(() => <p>the summary</p>);
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const NETWORK = "The connection dropped. Nothing was lost.";
const shared = {
  workspaceId: NORTH.id,
  words: setupPageWords,
  access: testAccessWords(),
};
const PAGES = [
  {
    ui: <SetupChecklistChunk {...shared} page="Setup checklist" />,
    title: "Setup checklist",
    loading: "Loading the checklist",
    failed: "Couldn't load the checklist",
    arrived: "the checklist",
  },
  {
    ui: <SetupCompleteChunk {...shared} page="Setup complete" />,
    title: "Setup complete",
    loading: "Loading what's running",
    failed: "Couldn't load what's running",
    arrived: "the summary",
  },
];

describe("a setup page whose code does not arrive", () => {
  beforeEach(() => {
    code.fails = true;
    setSetupPage();
  });

  it.each(PAGES)(
    "$title keeps its title while the code arrives, says it can't load, and Retry asks again",
    async ({ ui, title, loading, failed, arrived }) => {
      const { user } = renderSetupPage(ui);
      const heading = () => screen.getByRole("heading", { level: 1 });
      expect(heading()).toHaveTextContent(title);
      expect(screen.getByText(loading)).toBeInTheDocument();
      expect(await screen.findByText(failed)).toBeInTheDocument();
      expect(screen.getByText(NETWORK)).toBeInTheDocument();
      expect(heading()).toHaveTextContent(title);
      code.fails = false;
      await user.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByText(arrived)).toBeInTheDocument();
    },
  );
});
// Tests B5's and B7's chunk boundary (P147, B64): the skeleton with its title, the error with Retry, and the page once the code comes.

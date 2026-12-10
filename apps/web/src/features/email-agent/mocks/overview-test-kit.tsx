import { screen, within } from "@testing-library/react";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import {
  holdReferenceMorning,
  holdWithout,
  readMessages,
  renderInPage,
  settled,
  WS,
} from "@/lib/reads/mocks/page-test-kit";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

import { OverviewPage } from "../components/overview-page";
import { overviewWords } from "../lib/overview-words";
import { resetMockEmails } from "@/features/email-agent/services/emails-service.mock";

export { holdReferenceMorning, holdWithout, settled, WS };

export const overviewTestWords = () =>
  overviewWords(readMessages("email-agent"));

export function openOverview() {
  const words = overviewTestWords();
  const access = testAccessWords();
  return renderInPage(
    <ReadVisitProvider>
      <OverviewPage workspaceId={WS} words={words} access={access} />
    </ReadVisitProvider>,
  );
}

export function beforeOverview(release: "mvp" | "v1" = "mvp") {
  setMockControls({ ...DEFAULT_CONTROLS, release });
  resetMockEmails();
  holdReferenceMorning();
}

export const outcomeCard = async (label: string) =>
  within(
    await screen.findByRole("article", { name: label }, { timeout: 4000 }),
  );
// Test kit for F1: its words from the message file, the overview rendered in a page's providers, and a card found by its label.

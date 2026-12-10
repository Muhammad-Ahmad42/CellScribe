import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import {
  readMessages,
  renderInPage,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

import { AskPage } from "../components/ask-page";
import { type AskWords, askWords } from "../lib/ask-words";

export { holdReferenceMorning, WS } from "@/lib/reads/mocks/page-test-kit";

export const WAIT = { timeout: 5000 };

export const testAskWords = (): AskWords =>
  askWords({ questions: readMessages("ask/questions") });

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function openAsk({ search = "", onUrlUpdate }: Opening = {}) {
  renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      <AskPage
        workspaceId={WS}
        words={testAskWords()}
        access={testAccessWords()}
      />
    </NuqsTestingAdapter>,
  );
  return { user: userEvent.setup() };
}

export const box = () =>
  screen.findByRole("textbox", { name: "Your question" }, WAIT);
// Test kit for D11: its words from the message file, and the page rendered in a frame with an address.

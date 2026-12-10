import {
  NuqsTestingAdapter,
  type OnUrlUpdateFunction,
} from "nuqs/adapters/testing";
import type { ReactElement } from "react";

import { Toaster } from "@/components/feedback/toaster";
import { renderInPage } from "@/lib/reads/mocks/page-test-kit";

import { type EmailsWords, emailsWords } from "../lib/emails-words";
import type { EmailListItem, EmailPage } from "../schemas/emails-schema";
import { emailsFixtures } from "./emails.fixtures";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";

export {
  holdReferenceMorning,
  holdWithout,
  settled,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

export const testEmailsWords = (): EmailsWords =>
  emailsWords(readMessages("email-agent"));

type Opening = { search?: string; onUrlUpdate?: OnUrlUpdateFunction };

export function renderWithUrl(ui: ReactElement, opening: Opening = {}) {
  const { search = "", onUrlUpdate } = opening;
  return renderInPage(
    <NuqsTestingAdapter
      hasMemory
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
    >
      {ui}
      <Toaster label="Message" regionLabel="Messages" />
    </NuqsTestingAdapter>,
  );
}

export function pageOf(
  data: readonly EmailListItem[],
  more: Partial<EmailPage> = {},
): EmailPage {
  return { data: [...data], next_cursor: null, ...more };
}

export const ROWS = emailsFixtures.list;
// Test kit for F2: its words from the message file, a page rendered with an address, and a page of emails.

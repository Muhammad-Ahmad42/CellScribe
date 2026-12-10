import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import { type ReportsWords, reportsWords } from "../lib/reports-words";

export {
  holdReferenceMorning,
  holdWithout,
  renderInPage,
  settled,
  Toggled,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

export function testReportsWords(): ReportsWords {
  return reportsWords(readMessages("reports"));
}
// Test kit for the report cards: the shared page kit, and their words from the message file.

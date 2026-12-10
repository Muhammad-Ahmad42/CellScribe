import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import { type AnalysesWords, analysesWords } from "../lib/analyses-words";

export {
  holdReferenceMorning,
  readMessages,
  renderInPage,
  settled,
  Toggled,
  WS,
} from "@/lib/reads/mocks/page-test-kit";

export const RUN = "019a8c3a-4e65-7f76-b087-c19daebfc005";

export function testAnalysesWords(): AnalysesWords {
  return analysesWords(readMessages("analyses"));
}
// Test kit for D1's and E6's analyses parts: the shared page kit, the fixture run's ID, and their words from the message file.

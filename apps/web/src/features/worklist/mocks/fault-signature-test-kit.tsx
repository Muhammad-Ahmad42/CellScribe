import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";

import {
  type FaultSignatureWords,
  faultSignatureSchema,
} from "../lib/fault-signature-words";
import { sharedSchema, statesSchema } from "../lib/worklist-words";

const json = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(join(process.cwd(), `messages/en/${name}.json`), "utf8"),
  );

const worklist = json("worklist");

export const testFaultSignatureWords: FaultSignatureWords = {
  own: faultSignatureSchema.parse(worklist.faultSignatures),
  shared: sharedSchema.parse(worklist.shared),
  states: statesSchema.parse(json("states")),
};

export const testSignatureAccess = testAccessWords();
// Test kit for D7: its real words, read from the message files as the server reader gives them, and A8's words.

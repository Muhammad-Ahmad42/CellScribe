import { readFileSync } from "node:fs";
import { join } from "node:path";

import { type AccessWords, accessStatesSchema } from "./access-words";

function readStates() {
  const file = join(process.cwd(), "messages", "en", "states.json");
  return accessStatesSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

export function testAccessWords(): AccessWords {
  const states = readStates();
  return {
    denied: states.accessDenied,
    notFound: states.notFound,
    start: states.start,
    cause: states.cause,
    reference: states.reference,
    retry: states.retry,
    signOut: states.signOut,
    documents: {
      accessDenied: "Access denied · CellScribe",
      pageNotFound: "Page not found · CellScribe",
    },
  };
}
// Test kit for A8, A9 and the guard: their words read from messages/en/states.json, as the server reader gives them.
